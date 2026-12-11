// 76 소금은 물에 어떻게 녹을까 — 장면. 시각은 모두 plan.mjs(같은 시계), 분자 자리·개수·짙기·빠르기는 model.mjs(한 자),
// 분자 그리기는 molecules.mjs(77 물과 얼음이 가져다 씀).
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 물 분자가 흔들리며(열운동) 이온을 당기고, 이온이 떨어져 껍질에 싸여 퍼지고,
// 녹은 이온이 다시 붙는다. 빛나는 것(lit)은 에너지뿐: 801 °C 에서 녹은 소금, 물의 열이 이온 쪽으로 흐르는 화살표, 데우는 판.
// 질감 층(film, 2026-11-22): 밝은 곳의 자리 = 무대 가운데. 위쪽 280 px 규칙(2026-12-08): 머리글·쪽지·포스터 글은 모두 y 280 아래.
import * as K from './kit.mjs';
import * as Mo from './molecules.mjs';
import * as Mdl from './model.mjs';
import {plan, balFrame, HOOK_FF, HOOK_F, SLOW_SPS, ESS_SPS} from './plan.mjs';
const {PAL, W, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, mix, rgba, prog, fadeIn, fadeOut, win} = K;
const {add, sub, mul, norm, len} = Mo;

export const theme = 'film';
// 분자가 자막 뒤를 채우는 장면은 자막 밑에 판을 깐다(글자가 읽히게 — pipeline/render/README.md '자막')
export const captionLayout = Object.fromEntries(['zoom', 'lattice', 'water', 'essence', 'corner', 'shell'].map(k => [k, {plate: true}]));
export const look = {background: {cx: 0.5, cy: 0.47}};
const P = ctx => plan(ctx.tl);
const D = Mo.D_NACL, ZM = Mdl.ZMAX;

// ---------------------------------------------------------------------------------------------------
// 세계: 균형 시뮬레이션(BAL)의 결정. 꼭짓점 Cl⁻(처음 결정의 (19, 9, 2))이 추적하는 이온.
// ---------------------------------------------------------------------------------------------------
const SIM = () => Mdl.sims();
const BC = Mdl.BAL_CFG;
const ionIdx = (i, j, k) => (k * BC.nj + j) * BC.ni + i;
const ION_CORNER = ionIdx(19, 9, 2), ION_NA2 = ionIdx(18, 9, 2);
const NB_CORNER = [ionIdx(18, 9, 2), ionIdx(19, 8, 2), ionIdx(19, 9, 1)];
const CORNER = [BC.x0 + 19 * D, BC.y0 + 9 * D, Mdl.Z0 + 2 * D];
const kindOf = (sim, i) => sim.itype[i] ? 'Cl' : 'Na';
const hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
/** 열운동(제자리 떨림, 약 0.1 Å) */
const jig = (i, t, a = 0.09) => [a * Math.sin(2.3 * t + 6.28 * hash(i, 1)), a * Math.sin(1.9 * t + 6.28 * hash(i, 2)), a * Math.sin(2.1 * t + 6.28 * hash(i, 3))];
/** 이온의 깊이 어둡게(판의 뒤쪽 층일수록) */
const zDim = z => clamp((ZM - z) / ZM) * 0.42;

/** 물 분자 방향: 가까운 이온(4.2 Å 안)이 있으면 그 쪽으로(양이온 ← 산소, 음이온 ← 수소), 없으면 천천히 도는 방향 */
function waterDir(w, p, t, ionList) {
  const base = Mo.dirFromAngles(1.2 + 0.8 * Math.sin(0.35 * t + 6.28 * hash(w, 4)), 6.28 * hash(w, 5) + 0.3 * t * (hash(w, 6) - 0.5), 6.28 * hash(w, 7) + 0.25 * t);
  let best = null, bd = 4.2;
  for (const it of ionList) { const dx = it.p[0] - p[0]; if (dx > bd || dx < -bd) continue; const dy = it.p[1] - p[1]; if (dy > bd || dy < -bd) continue; const d = Math.hypot(dx, dy, it.p[2] - p[2]); if (d < bd) { bd = d; best = it; } }
  if (!best) return base;
  const q = smooth((4.2 - bd) / 1.3) * (best.orient ?? 1);
  const want = best.kind === 'Na' ? [Mo.dipoleFromCation(p, best.p), Mo.perp(Mo.dipoleFromCation(p, best.p), [0, 0, 1])] : Mo.dipoleToAnion(p, best.p, [0, 0, 1]);
  return Mo.blendDir(base, want, q);
}
/** 물 분자를 이온·결정 밖으로 밀어낸다(대본대로 움직이는 이온과 겹치지 않게) */
function pushOut(p, obst) {
  let q = p;
  for (const o of obst) { const v = sub(q, o.p), d = len(v); if (d < o.r && d > 1e-4) q = add(o.p, mul(v, o.r / d)); }
  return q;
}
/**
 * 한 장면의 분자를 모아 그린다.
 * ions: [{i, kind, p, alpha, dim, col}] / waters: [{w, p, alpha, dim, colO, colH}] / cull: 화면 밖은 빼기
 */
function drawWorld(stage, cam, ions, waters, t, o = {}) {
  const items = [], m = 60, onScreen = p => { const s = cam.P(p); return s[0] > -m && s[0] < W + m && s[1] > (o.yTop ?? -m) && s[1] < (o.yBot ?? 1920 + m); };
  const ionList = ions.filter(it => (it.alpha ?? 1) > 0.05);
  // 초점: 설명하는 자리에서 먼 물 분자는 옅게(참고 영상의 '설명하는 분자만 또렷하게')
  const fo = o.focus, fw = p => { if (!fo) return 1; const d = Math.hypot(p[0] - fo.p[0], p[1] - fo.p[1]); return lerp(1, fo.min ?? 0.2, smooth((d - fo.r0) / (fo.r1 - fo.r0))); };
  for (const it of ions) if (onScreen(it.p)) items.push({kind: it.kind, p: it.p, alpha: (it.alpha ?? 1) * (fo && fo.ions ? fw(it.p) : 1), dim: it.dim ?? zDim(it.p[2]), col: it.col, scale: it.scale});
  for (const wt of waters) {
    if (!onScreen(wt.p)) continue;
    const a = (wt.alpha ?? 1) * (wt.keep ? 1 : fw(wt.p) * (o.waterAlpha ?? 1));
    if (a <= 0.02) continue;
    const [d, e] = wt.dir || waterDir(wt.w, wt.p, t, ionList);
    items.push({kind: 'W', p: wt.p, d, e, alpha: a, dim: wt.dim ?? zDim(wt.p[2]) + (o.waterDim ?? 0.12), colO: wt.colO, colH: wt.colH});
  }
  Mo.drawMolecules(stage, cam, items, {dimMax: 0, extra: o.extra});
}
/** 시뮬레이션 틀 f(실수)의 분자 목록 */
function simItems(sim, f, t, o = {}) {
  const S = Mdl.stateAt(sim, f), ions = [], waters = [];
  for (let i = 0; i < sim.NI; i++) {
    const st = S.st[i]; if (st === 2) continue;
    let p = [S.ip[3 * i], S.ip[3 * i + 1], S.ip[3 * i + 2]];
    if (st === 0) p = add(p, jig(i, t));
    ions.push({i, kind: kindOf(sim, i), p, free: st === 1});
  }
  for (let w = 0; w < sim.NW; w++) waters.push({w, p: [S.wp[3 * w], S.wp[3 * w + 1], S.wp[3 * w + 2]]});
  return {ions, waters, S};
}
/** BAL 의 처음 결정(틀 0) + 천천히 움직이는 물(틀을 SLOW_SPS 걸음/초로 보간). over: 대본대로 움직이는 이온 {i: p}. */
function frozenWorld(t, t0, over = {}, o = {}) {
  const B = SIM().BAL, F0 = B.frames[0], ions = [], obst = [];
  for (let i = 0; i < B.NI; i++) {
    if (o.hide && o.hide.has(i)) continue;
    const base = over[i] || [F0.ip[3 * i], F0.ip[3 * i + 1], F0.ip[3 * i + 2]];
    const p = add(base, jig(i, t));
    ions.push({i, kind: kindOf(B, i), p});
    obst.push({p, r: B.itype[i] ? 2.95 : 2.3});
  }
  const f = Math.max(0, (t - t0) * SLOW_SPS / B.stride), S = Mdl.stateAt(B, f), waters = [];
  const near = obst.filter(x => x.p[0] > (o.x0 ?? -1e9) && x.p[1] > (o.y0 ?? -1e9));
  for (let w = 0; w < B.NW; w++) {
    let p = [S.wp[3 * w], S.wp[3 * w + 1], S.wp[3 * w + 2]];
    if (o.skipW && o.skipW.has(w)) continue;
    p = pushOut(p, near.filter(x => Math.abs(x.p[0] - p[0]) < 3.2 && Math.abs(x.p[1] - p[1]) < 3.2));
    waters.push({w, p});
  }
  return {ions, waters};
}

// ---------------------------------------------------------------------------------------------------
// 카메라
// ---------------------------------------------------------------------------------------------------
const YAW = -13, PITCH = 9;
const CAM_LAT = Mo.camera({cx: 540, cy: 860, k: 22, yaw: YAW, pitch: PITCH, at: [58, 20, Mdl.Z0 + D]});
const CAM_CORNER = Mo.camera({cx: 540, cy: 840, k: 34, yaw: YAW, pitch: PITCH, at: add(CORNER, [-1.5, -1.0, -2.8])});
const CAM_BAL = Mo.camera({cx: 540, cy: 919, k: 11, yaw: -10, pitch: 8, at: [40, 29, Mdl.Z0 + D]});
const camLerp = (a, b, q) => Mo.camera({cx: lerp(a.cx, b.cx, q), cy: lerp(a.cy, b.cy, q), k: Math.exp(lerp(Math.log(a.k), Math.log(b.k), q)), yaw: lerp(a.yaw, b.yaw, q), pitch: lerp(a.pitch, b.pitch, q), at: Mo.lerp3(a.at, b.at, q)});

/** 배율 표시(실물 대비) */
function magReadout(stage, cam, y = 560, a = 1) {
  K.bigNumber(stage, '실물 대비 ' + Mo.fmtMag(cam.M), 540, y, {size: 56, color: PAL.warmHi, alpha: a});
}
/** 자 막대: 그 배율에서 화면 폭 약 1/4 이 되는 1·2·5 단위 */
function autoBar(stage, cam, x, y, a = 1) {
  const pxPerM = cam.k * 1e10, target = 230 / pxPerM, e = Math.floor(Math.log10(target)), b = [1, 2, 5].map(v => v * 10 ** e).concat([10 ** (e + 1)]);
  const L = b.reduce((best, v) => Math.abs(v - target) < Math.abs(best - target) ? v : best, b[0]);
  const fmt = L >= 1e-3 ? `${+(L * 1e3).toPrecision(2)} mm` : L >= 1e-6 ? `${+(L * 1e6).toPrecision(2)} μm` : `${+(L * 1e9).toPrecision(2)} nm`;
  Mo.scaleBar(stage, cam, x, y, L * 1e10, fmt, {alpha: a});
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 작은 결정이 겉에서부터 이온을 잃고(빨리 감기), 되감아 처음 결정으로
// ---------------------------------------------------------------------------------------------------
const HC = Mdl.HOOK_CFG;
const CAM_HOOK = Mo.camera({cx: 540, cy: 905, k: 30, yaw: -16, pitch: 12, at: [HC.x0 + 3 * D, HC.y0 + 3 * D, Mdl.Z0 + D]});
function hookFrame(pl, t) {
  if (t <= pl.ff[1]) return HOOK_F * clamp(t / pl.ff[1]);
  if (t <= pl.rw[0]) return HOOK_F;
  if (t <= pl.rw[1]) return HOOK_F * (1 - easeInOut((t - pl.rw[0]) / (pl.rw[1] - pl.rw[0])));
  return Math.min(HOOK_F, (t - pl.rw[1]) * SLOW_SPS / HC.stride);
}
function hook(stage, t, p, ctx) {
  const pl = P(ctx), H = SIM().HOOK, f = hookFrame(pl, t), {ions, waters} = simItems(H, f, t);
  drawWorld(stage, CAM_HOOK, ions, waters, t, {waterDim: 0.12});
  const q = prog(t, pl.morph[0], pl.morph[1]);
  K.note(stage, t < pl.rw[0] ? '빨리 감기 · 계산한 모형' : t < pl.rw[1] + 0.3 ? '되감기' : '', 540, 1222, {alpha: 1 - q});
  K.posterTitle(stage, q);
}

// ---------------------------------------------------------------------------------------------------
// glass — 두 '녹다': 얼음의 융해(열을 받아) ↔ 소금의 용해(실온의 물에 섞여 듦), 그리고 801 °C
// ---------------------------------------------------------------------------------------------------
const GL = {L: 290, R: 790, top: 640, bot: 1060, w: 330};       // 유리컵(화면 px): 높이 7 cm 를 420 px 로 — 실물 대비 0.39 배
export const GLASS_PX_PER_M = (GL.bot - GL.top) / 0.07;
function glassShape(stage, cx, a = 1, water = 0.78) {
  const c = stage.ctx, x0 = cx - GL.w / 2, x1 = cx + GL.w / 2, wy = GL.bot - (GL.bot - GL.top) * water;
  withAlpha(c, a, () => {
    rect(c, x0 + 8, wy, GL.w - 16, GL.bot - wy - 8, 4, rgba('#3E5868', 0.55));
    line(c, [[x0 + 8, wy], [x1 - 8, wy]], rgba('#8FB3C8', 0.8), 2);
    c.save(); c.lineWidth = 6; c.strokeStyle = rgba('#C9CED2', 0.55); c.beginPath(); c.moveTo(x0, GL.top); c.lineTo(x0 + 4, GL.bot); c.lineTo(x1 - 4, GL.bot); c.lineTo(x1, GL.top); c.stroke(); c.restore();
  });
}
/** 소금 알갱이 무더기(정육면체들 — 무광 흰색 면 셋) : 화면 px 크기 s, 녹은 몫 q(작아짐) */
const PILE = Array.from({length: 26}, (_, i) => ({x: (hash(i, 11) - 0.5) * 120, y: -hash(i, 12) * 26 - (Math.abs(hash(i, 11) - 0.5) < 0.25 ? 10 : 0), s: 0.75 + 0.5 * hash(i, 13), r: (hash(i, 14) - 0.5) * 0.7}));
function cubeAt(c, x, y, s, a = 1, rot = 0) {
  if (s < 0.4 || a <= 0.01) return;
  const cs = Math.cos(rot), sn = Math.sin(rot), P2 = (u, v) => [x + (u * cs - v * sn), y + (u * sn + v * cs)];
  const h = s, d = s * 0.45;
  withAlpha(c, a, () => {
    K.poly(c, [P2(-h / 2, -h / 2), P2(h / 2, -h / 2), P2(h / 2, h / 2), P2(-h / 2, h / 2)], '#DCD8D0');
    K.poly(c, [P2(-h / 2, -h / 2), P2(-h / 2 + d, -h / 2 - d), P2(h / 2 + d, -h / 2 - d), P2(h / 2, -h / 2)], '#F1EEE8');
    K.poly(c, [P2(h / 2, -h / 2), P2(h / 2 + d, -h / 2 - d), P2(h / 2 + d, h / 2 - d), P2(h / 2, h / 2)], '#B7B2AA');
  });
}
function saltPile(stage, cx, y, k, q, a = 1) {
  const c = stage.ctx, g = 0.5e-3 * k * (1 - q);                 // 0.5 mm 알갱이(정제 소금 기준)
  PILE.forEach(pp => cubeAt(c, cx + pp.x * k / GLASS_PX_PER_M * 1.0, y + pp.y * k / GLASS_PX_PER_M, g * pp.s, a, pp.r));
}
function iceCube(stage, cx, y, s, a = 1) {
  const c = stage.ctx, d = s * 0.4;
  withAlpha(c, a, () => {
    K.poly(c, [[cx - s / 2, y - s / 2], [cx + s / 2, y - s / 2], [cx + s / 2, y + s / 2], [cx - s / 2, y + s / 2]], rgba('#BFD8E6', 0.85));
    K.poly(c, [[cx - s / 2, y - s / 2], [cx - s / 2 + d, y - s / 2 - d], [cx + s / 2 + d, y - s / 2 - d], [cx + s / 2, y - s / 2]], rgba('#E3EFF5', 0.9));
    K.poly(c, [[cx + s / 2, y - s / 2], [cx + s / 2 + d, y - s / 2 - d], [cx + s / 2 + d, y + s / 2 - d], [cx + s / 2, y + s / 2]], rgba('#98B9CB', 0.9));
  });
}
const T_AX = {x0: 150, x1: 900, y: 1196, max: 900};
const tx = T => T_AX.x0 + (T_AX.x1 - T_AX.x0) * T / T_AX.max;
function thermoAxis(stage, a, marks) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  K.unlitRect(stage, T_AX.x0 - 40, T_AX.y - 30, T_AX.x1 - T_AX.x0 + 110, 70, a);
  withAlpha(c, a, () => {
    line(c, [[T_AX.x0, T_AX.y], [T_AX.x1, T_AX.y]], PAL.ink, 2);
    // 0 의 숫자는 '얼음 0' 표지가 맡는다(아래 줄의 '물 20' 표지와 붙지 않게)
    for (const T of [0, 200, 400, 600, 800]) { line(c, [[tx(T), T_AX.y - 6], [tx(T), T_AX.y + 6]], PAL.ink, 2); if (T > 0) stage.text(String(T), tx(T), T_AX.y + 24, {size: 24, weight: 500, color: PAL.muted, align: 'center'}); }
    stage.text('°C', T_AX.x1 + 40, T_AX.y + 24, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    for (const m of marks) if (m.a > 0.01) withAlpha(c, m.a, () => {
      // below: 축 아래 줄(눈금 숫자 줄)에 위로 향한 표지 — 바로 옆 표지와 위아래로 엇갈려 붙지 않게
      const sg = m.below ? -1 : 1;
      K.poly(c, [[tx(m.T), T_AX.y - 8 * sg], [tx(m.T) - 9, T_AX.y - 24 * sg], [tx(m.T) + 9, T_AX.y - 24 * sg]], m.col);
      K.uText(stage, m.label, tx(m.T) + (m.dx || 0), m.below ? T_AX.y + 24 : T_AX.y - 40, {size: 24, weight: 700, color: m.col, align: m.align || 'center', ...K.so});
    });
  });
}
function glass(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, a0 = fadeIn(t, pl.gl0, 0.4);
  K.headList(stage, t, [[pl.gl0, '우리말로는 둘 다 녹는다', '융해와 용해'], [pl.cru, '소금을 열로 녹이려면', '801 °C']], a0);
  const m = prog(t, pl.melt[0], pl.melt[1]);
  // 왼쪽: 얼음(열을 받아 녹음) → s03 에 도가니로
  const cru = prog(t, pl.cru, pl.cru + 0.7);
  if (cru < 1) {
    withAlpha(c, a0 * (1 - cru), () => {
      glassShape(stage, GL.L, 1, 0.55 + 0.1 * m);
      const s = 140 * Math.cbrt(Math.max(0.05, 1 - 0.85 * m));
      iceCube(stage, GL.L, GL.bot - (GL.bot - GL.top) * (0.55 + 0.1 * m) + s * 0.1, s);
      // 둘레의 물에서 얼음으로 들어가는 열(에너지)
      for (let k = 0; k < 3; k++) { const ph = ((t - pl.gl0) * 0.8 + k / 3) % 1, y = 900 + k * 48; K.heatArrow(stage, [[GL.L - 150 + 50 * ph, y], [GL.L - 90 + 50 * ph, y]], a0 * (1 - cru) * Math.sin(Math.PI * ph) * 0.8 * (1 - m * 0.6), 5); K.heatArrow(stage, [[GL.L + 150 - 50 * ph, y + 20], [GL.L + 90 - 50 * ph, y + 20]], a0 * (1 - cru) * Math.sin(Math.PI * ph) * 0.8 * (1 - m * 0.6), 5); }
    });
  }
  if (cru > 0) crucible(stage, t, pl, cru * a0);
  // 오른쪽: 실온의 물 속 소금(열 화살표 없음) — 알갱이가 작아짐
  glassShape(stage, GL.R, a0, 0.78);
  saltPile(stage, GL.R, GL.bot - 14, GLASS_PX_PER_M, 0.55 * m, a0);
  K.note(stage, '빨리 감기', GL.R, GL.top - 26, {alpha: a0 * win(t, pl.melt[0], pl.melt[1])});
  // 이름
  // 아래 설명 줄은 온도 자가 나타나기 전에 옅게 사라진다(같은 줄에 온도 표지가 오므로 — 겹침 방지)
  const subA = 1 - fadeIn(t, pl.cru, 0.3);
  K.bigNumber(stage, '융해', GL.L, 1112, {size: 64, color: PAL.warmHi, alpha: a0 * fadeIn(t, pl.yung, 0.3)});
  K.bigNumber(stage, '용해', GL.R, 1112, {size: 64, color: PAL.coolHi, alpha: a0 * fadeIn(t, pl.yong, 0.3)});
  K.note(stage, '고체 → 액체(열)', GL.L, 1158, {size: 26, alpha: a0 * fadeIn(t, pl.yung, 0.3) * subA});
  K.note(stage, '물속에 고르게 섞여 듦', GL.R, 1158, {size: 26, alpha: a0 * fadeIn(t, pl.yong, 0.3) * subA});
  // 온도 자(s03)
  const Tc = lerp(20, 801, prog(t, pl.heat[0], pl.heat[1]));
  thermoAxis(stage, a0 * fadeIn(t, pl.cru + 0.3, 0.4), [
    {T: 0, label: '얼음 0', col: PAL.coolHi, a: 1, align: 'right', dx: 4},
    {T: 20, label: '물 20', col: PAL.ink, a: fadeIn(t, pl.room, 0.3), align: 'left', dx: 16, below: true},
    {T: Tc, label: Tc > 790 ? '801 · 소금' : `${Math.round(Tc)}`, col: PAL.warmHi, a: fadeIn(t, pl.heat[0], 0.3), align: 'right', dx: 12},
  ]);
}
function crucible(stage, t, pl, a) {
  const c = stage.ctx, cx = GL.L, top = 820, bot = 1040, wt = 220, wb = 150;
  const q = prog(t, pl.heat[0], pl.heat[1]), melted = smooth((t - pl.melt801) / 0.6);
  withAlpha(c, a, () => {
    // 데우는 판(달궈진 것 — lit)
    rect(c, cx - 150, bot + 6, 300, 22, 4, '#3B3A3E');
    lit(stage, cc => { cc.save(); cc.globalAlpha *= a * q; rect(cc, cx - 140, bot + 10, 280, 8, 3, '#FF6A2A'); rect(cc, cx - 140, bot + 12, 280, 3, 2, mix('#FF6A2A', '#FFFFFF', 0.5)); cc.restore(); }, {gain: 0.5});
    // 도가니(무광)
    K.poly(c, [[cx - wt / 2, top], [cx + wt / 2, top], [cx + wb / 2, bot], [cx - wb / 2, bot]], '#5E5B58');
    K.poly(c, [[cx - wt / 2 + 14, top + 8], [cx + wt / 2 - 14, top + 8], [cx + wb / 2 - 10, bot - 10], [cx - wb / 2 + 10, bot - 10]], '#2A2928');
    // 소금: 알갱이 → 녹은 액체(어둑한 붉은빛 — 801 °C 의 열복사, lit)
    if (melted < 1) PILE.slice(0, 14).forEach(pp => cubeAt(c, cx + pp.x * 0.7, bot - 22 + pp.y * 0.6, 9 * pp.s, 1 - melted, pp.r));
    if (melted > 0) lit(stage, cc => {
      cc.save(); cc.globalAlpha *= a * melted;
      K.poly(cc, [[cx - 66, bot - 48], [cx + 66, bot - 48], [cx + wb / 2 - 12, bot - 12], [cx - wb / 2 + 12, bot - 12]], '#E2552A');
      line(cc, [[cx - 60, bot - 46], [cx + 60, bot - 46]], mix('#E2552A', '#FFFFFF', 0.45), 3);
      cc.restore();
    }, {gain: 0.55});
  });
}

// ---------------------------------------------------------------------------------------------------
// zoom — 유리컵의 알갱이 → 돋보기(정육면체) → 한 꼭짓점으로 끊기지 않는 확대 → 이온
// ---------------------------------------------------------------------------------------------------
const GRAIN_A = 0.5e-3 * 1e10;                                    // 알갱이 한 변(Å) — 정제 소금 기준 0.5 mm
const MAG_GLASS = Mo.magnification(GLASS_PX_PER_M / 1e10);
const PX_CORNER = CAM_LAT.P(CORNER);                              // 확대가 끝나는 화면 자리(격자 장면의 꼭짓점 이온)
function zoomCam(pl, t) {
  // 배율 M(t): 0.39 → 20(s04) → 1,470만(s05). 화면의 고정점은 꼭짓점.
  const M1 = 20, M2 = CAM_LAT.M;
  let lnM;
  if (t < pl.mag1[0]) lnM = Math.log(MAG_GLASS);
  else if (t < pl.mag1[1]) lnM = lerp(Math.log(MAG_GLASS), Math.log(M1), easeInOut((t - pl.mag1[0]) / (pl.mag1[1] - pl.mag1[0])));
  else if (t < pl.mag2[0]) lnM = Math.log(M1);
  else lnM = lerp(Math.log(M1), Math.log(M2), easeInOut(clamp((t - pl.mag2[0]) / (pl.mag2[1] - pl.mag2[0]))));
  const k = Mo.pxPerAFor(Math.exp(lnM));
  // 고정점: 처음에는 유리컵 무더기 자리(790, 1046), 돋보기 무렵 꼭짓점 자리로 옮김
  const fx = lerp(GL.R + 20, PX_CORNER[0], prog(t, pl.mag1[0], pl.mag1[1])), fy = lerp(GL.bot - 20, PX_CORNER[1], prog(t, pl.mag1[0], pl.mag1[1]));
  return Mo.camera({cx: fx, cy: fy, k, yaw: YAW, pitch: PITCH, at: CORNER});
}
/** 정육면체 알갱이(Å 좌표, 꼭짓점 = CORNER, −x·−y·−z 쪽으로) — 같은 카메라로 */
function grainCube(stage, cam, off, a = 1, side = GRAIN_A) {
  if (a <= 0.01) return;
  const c = stage.ctx, C0 = add(CORNER, off), V = (x, y, z) => cam.P(add(C0, [x * side, y * side, z * side]));
  const face = (pts, col) => K.poly(c, pts.map(v => [v[0], v[1]]), col);
  withAlpha(c, a, () => {
    face([V(-1, -1, 0), V(0, -1, 0), V(0, 0, 0), V(-1, 0, 0)], '#BDB8AF');        // 앞
    face([V(-1, 0, 0), V(0, 0, 0), V(0, 0, -1), V(-1, 0, -1)], '#D6D2CA');         // 위
    face([V(0, -1, 0), V(0, -1, -1), V(0, 0, -1), V(0, 0, 0)], '#9C978F');         // 오른쪽
  });
}
const NEIGH_GRAINS = [[-1.45, -0.12, 0.2, 0.85], [0.75, -0.25, -0.6, 0.7], [-0.9, -0.2, -2.6, 1.0]];
/** 결정의 꼭짓점 근처 격자(확대 중간용, 세 층) — 화면 안의 자리만 */
function latticeNear(cam, t) {
  const out = [], span = Math.ceil(560 / (cam.k * D)) + 2;
  for (let k = 0; k < 3; k++) for (let j = 0; j <= Math.min(span, 9); j++) for (let i = 0; i <= Math.min(span, 19); i++) {   // 격자 장면과 같은 결정(BC 20 × 10)
    const p = [CORNER[0] - i * D, CORNER[1] - j * D, CORNER[2] - (2 - k) * D], s = cam.P(p);
    if (s[0] < -40 || s[0] > W + 40 || s[1] < -40 || s[1] > 1960) continue;
    const parity = (19 - i + 9 - j + k) % 2;                       // BAL 과 같은 자리 규칙(짝수 = Cl)
    out.push({kind: parity === 0 ? 'Cl' : 'Na', p: add(p, jig(i * 131 + j * 7 + k, t))});
  }
  return out;
}
function zoom(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, cam = zoomCam(pl, t);
  const molA = smooth((Math.log(cam.k) - Math.log(9)) / (Math.log(20) - Math.log(9)));
  // 유리컵(s04 앞쪽)
  const glassA = 1 - smooth((Math.log(cam.M) - Math.log(1.2)) / Math.log(3));
  if (glassA > 0.01) {
    const s = cam.k * 1e10 / GLASS_PX_PER_M, gx = cam.cx + (GL.R - (GL.R + 20)) * s, gy = cam.cy;
    c.save(); c.translate(cam.cx, cam.cy); c.scale(s, s); c.translate(-(GL.R + 20), -(GL.bot - 20));
    glassShape(stage, GL.R, glassA, 0.78); c.restore(); void gx; void gy;
  }
  // 알갱이들(정육면체) — 꼭짓점의 알갱이가 추적 대상
  const cubeA = 1 - molA;
  if (cubeA > 0.01) {
    for (const [ox, oy, oz, sc] of NEIGH_GRAINS) grainCube(stage, cam, [ox * GRAIN_A, oy * GRAIN_A, oz * GRAIN_A], cubeA * (1 - smooth((Math.log(cam.M) - Math.log(60)) / 1.0)), GRAIN_A * sc);
    grainCube(stage, cam, [0, 0, 0], cubeA);
    // 꼭짓점 표식
    const s = cam.P(CORNER); K.tracer(c, s[0], s[1], 20, win(t, pl.mag1[1] - 0.2, pl.mag2[1] - 0.6, 0.3) * cubeA);
  }
  if (molA > 0.01) {
    const ions = latticeNear(cam, t).map(x => ({...x, alpha: molA}));
    const B = SIM().BAL, F0 = B.frames[0], waters = [];
    for (let w = 0; w < B.NW; w++) waters.push({w, p: [F0.wp[3 * w], F0.wp[3 * w + 1], F0.wp[3 * w + 2]], alpha: molA});
    drawWorld(stage, cam, ions, waters, t);
  }
  // 계기: 배율 · 자
  K.headList(stage, t, [[pl.zo0, '배율 = 실물 대비 · 휴대전화 화면 폭 7 cm 기준', '소금 알갱이 속으로']]);
  K.topNotes(stage, t < pl.mag2[0] ? ['정제 소금 기준(한 변 약 0.5 mm)'] : ['모형 그림 · 이온은 빛으로 볼 수 없는 크기'], fadeIn(t, pl.zo0 + 0.3, 0.4));
  magReadout(stage, cam, 548, fadeIn(t, pl.zo0 + 0.2, 0.4));
  autoBar(stage, cam, 90, 1204, fadeIn(t, pl.zo0 + 0.2, 0.4));
  K.tagBox(stage, '정육면체', PX_CORNER[0] - 150, PX_CORNER[1] + 150, {alpha: win(t, pl.cube - 0.1, pl.mag2[0] + 0.2, 0.3)});
  if (molA > 0.5) ionTags(stage, cam, t, fadeIn(t, pl.mag2[1] - 0.2, 0.4));
}
function ionTags(stage, cam, t, a) {
  if (a <= 0.01) return;
  const pNa = cam.P(add(CORNER, [-D, 0, 0])), pCl = cam.P(add(CORNER, [-2 * D, -D, 0]));
  K.tagBox(stage, 'Na⁺', pNa[0] - 10, pNa[1] - 62, {alpha: a, color: Mo.COL.Na});
  K.tagBox(stage, 'Cl⁻', pCl[0] - 10, pCl[1] + 70, {alpha: a, color: Mo.COL.Cl});
}

// ---------------------------------------------------------------------------------------------------
// lattice — Na⁺ · Cl⁻ 이 세 방향으로 번갈아, 안쪽 이온은 여섯 이웃에게
// ---------------------------------------------------------------------------------------------------
const INNER = ionIdx(15, 6, 1);                                    // 가운데 층의 안쪽 이온
function lattice(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, B = SIM().BAL, {ions, waters} = frozenWorld(t, pl.la0);
  const na = fadeIn(t, pl.na, 0.3) * (1 - fadeIn(t, pl.cl, 0.3)), cl = fadeIn(t, pl.cl, 0.3) * (1 - fadeIn(t, pl.dirs3, 0.3));
  const pull = fadeIn(t, pl.pull, 0.4);
  // 앞 층을 옅게(가운데 층의 안쪽 이온과 여섯 끈이 보이게)
  const P0 = ions.find(x => x.i === INNER).p, nbs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => add(P0, mul(v, D)));
  for (const it of ions) {
    if (B.itype[it.i] === 0 && na > 0) it.dim = (it.dim ?? zDim(it.p[2])) * (1 - na) + 0;
    if (B.itype[it.i] === 0 && cl > 0) it.alpha = 1 - 0.55 * cl;
    if (B.itype[it.i] === 1 && na > 0) it.alpha = 1 - 0.55 * na;
    if (pull > 0 && Math.abs(it.p[2] - (Mdl.Z0 + 2 * D)) < 0.5 && Math.hypot(it.p[0] - P0[0], it.p[1] - P0[1]) < 1.6 * D && it.i !== INNER) it.alpha = (it.alpha ?? 1) * (1 - 0.78 * pull);
  }
  drawWorld(stage, CAM_LAT, ions, waters, t, {waterAlpha: 0.55, waterDim: 0.25});
  // 여섯 끈(끌림의 표식 — 무광)
  nbs.forEach((q, i) => Mo.link(stage, CAM_LAT, P0, q, {alpha: fadeIn(t, pl.sixLinks[i], 0.15) * 0.95, width: 4}));
  const s0 = CAM_LAT.P(P0); K.tracer(c, s0[0], s0[1], 26, pull);
  // 세 방향 화살표(한 줄이 번갈아)
  const d3 = win(t, pl.dirs3, pl.pull, 0.3);
  if (d3 > 0.01) { const o = CAM_LAT.P(add(CORNER, [-6 * D, -3 * D, 0]));
    for (const [v, lab] of [[[1, 0, 0], ''], [[0, 1, 0], ''], [[0, 0, 1], '']]) { const e = CAM_LAT.P(add(add(CORNER, [-6 * D, -3 * D, 0]), mul(v, 2.6 * D))); withAlpha(c, d3, () => K.arrow(c, [o[0], o[1]], [e[0], e[1]], PAL.line, 4)); void lab; } }
  K.headList(stage, t, [[pl.la0, '소금 결정 = 이온의 격자', '+ 와 − 가 번갈아'], [pl.pull, '반대 전하끼리 끌어당김', '안쪽 이온 = 이웃 여섯']]);
  K.topNotes(stage, ['공의 크기 비는 실제(Na⁺ 102 pm, Cl⁻ 181 pm), 색은 구별용', '모형 그림 · 세 층 두께로 자른 단면'], 1);
  K.tagBox(stage, 'Na⁺ 나트륨 이온 (+)', 300, 560, {alpha: fadeIn(t, pl.na, 0.3), color: Mo.COL.Na});
  K.tagBox(stage, 'Cl⁻ 염화 이온 (−)', 760, 560, {alpha: fadeIn(t, pl.cl, 0.3), color: Mo.COL.Cl});
  K.bigNumber(stage, '이웃 6', s0[0], s0[1] + 120, {size: 52, alpha: fadeIn(t, pl.six + 0.6, 0.3)});
  Mo.scaleBar(stage, CAM_LAT, 90, 1204, 10, '1 nm');
}

// ---------------------------------------------------------------------------------------------------
// water — 물 분자의 두 끝(δ−·δ+), 그리고 Na⁺ 에는 산소 쪽, Cl⁻ 에는 수소 쪽
// ---------------------------------------------------------------------------------------------------
const W1 = (() => {   // 꼭짓점 오른쪽 위의 물 분자 하나(BAL 틀 0 에서 고름)
  const B = SIM().BAL, F0 = B.frames[0]; let best = -1, bd = 1e9; const tgt = add(CORNER, [6.5, 5.5, 0]);
  for (let w = 0; w < B.NW; w++) { const d = Math.hypot(F0.wp[3 * w] - tgt[0], F0.wp[3 * w + 1] - tgt[1], F0.wp[3 * w + 2] - tgt[2]); if (d < bd) { bd = d; best = w; } }
  return best;
})();
// 닿는 물 분자 둘: Na⁺ (꼭짓점 왼쪽 이웃의 위)와 Cl⁻ (꼭짓점 위) — 자리는 수화 거리에서 계산
const DOCK = {
  na: {ion: ionIdx(18, 9, 2), dir: norm([0, 1, 0.35]), r: 2.4},
  cl: {ion: ION_CORNER, dir: norm([0.5, 1, 0.3]), r: 3.15},
};
function water(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, B = SIM().BAL, F0 = B.frames[0];
  const zin = prog(t, pl.waIn[0], pl.waIn[1]), zout = prog(t, pl.waOut[0], pl.waOut[1]);
  const W1p = [F0.wp[3 * W1], F0.wp[3 * W1 + 1], F0.wp[3 * W1 + 2]];
  const camBig = Mo.camera({cx: 540, cy: 820, k: 95, yaw: 0, pitch: 0, at: W1p});
  const cam = zin < 1 ? camLerp(CAM_LAT, camBig, zin) : camLerp(camBig, CAM_CORNER, zout);
  // 닿는 물 분자의 자리(이온 둘레 수화 거리, 방향은 대본)
  const dockPos = k => { const d = DOCK[k], ip = [F0.ip[3 * d.ion], F0.ip[3 * d.ion + 1], F0.ip[3 * d.ion + 2]]; return add(ip, mul(d.dir, d.r)); };
  const qNa = prog(t, pl.dockNa[0], pl.dockNa[1]), qCl = prog(t, pl.dockCl[0], pl.dockCl[1]);
  const dockW = {na: nearestW(dockPos('na'), [W1]), cl: nearestW(dockPos('cl'), [W1])};
  const {ions, waters} = frozenWorld(t, pl.wa0);
  // 주인공 물 분자: 쌍극자 방향을 고정해 보인다(δ 이름표가 읽히게) — 천천히 돎
  const dMain = Mo.dirFromAngles(Math.PI, 0, 0);                 // 수소가 아래로
  const neg = fadeIn(t, pl.negQ, 0.4), pos = fadeIn(t, pl.pos, 0.4);
  for (const wt of waters) {
    if (wt.w === W1) { const u = t - pl.wa0, wob = 0.25 * Math.sin(0.7 * u), roll = 0.35 * Math.sin(0.45 * u);   // 주인공: 자리 고정 + 제자리 흔들림(평면이 화면을 보게)
      wt.p = add(W1p, mul(jig(W1, t, 0.12), 1)); wt.keep = true;
      const d = norm([Math.sin(wob), -Math.cos(wob), 0]), e0 = norm([Math.cos(wob) * Math.cos(roll), Math.sin(wob) * Math.cos(roll), Math.sin(roll)]);
      wt.dir = [d, norm(sub(e0, mul(d, Mo.dot(e0, d))))];
      wt.colO = mix(Mo.COL.O, '#4F86C6', 0.75 * neg); wt.colH = mix(Mo.COL.H, '#F2A060', 0.75 * pos); }
    for (const k of ['na', 'cl']) if (wt.w === dockW[k]) {
      const q = k === 'na' ? qNa : qCl, tgt = dockPos(k), ion = ions.find(x => x.i === DOCK[k].ion).p;
      wt.p = Mo.lerp3(wt.p, tgt, q);
      const want = k === 'na' ? [Mo.dipoleFromCation(wt.p, ion), Mo.perp(Mo.dipoleFromCation(wt.p, ion))] : Mo.dipoleToAnion(wt.p, ion);
      wt.dir = Mo.blendDir(waterDir(wt.w, wt.p, t, []), want, q);
      wt.colO = mix(Mo.COL.O, '#4F86C6', 0.6 * fadeIn(t, pl.waOut[1], 0.4)); wt.colH = mix(Mo.COL.H, '#F2A060', 0.6 * fadeIn(t, pl.waOut[1], 0.4));
    }
  }
  void dMain;
  const solo = 1 - smooth((zin - 0.6) / 0.4) + smooth((zout - 0.2) / 0.5);   // 주인공만 또렷할 때 나머지를 어둡게
  for (const wt of waters) if (wt.w !== W1 && wt.w !== dockW.na && wt.w !== dockW.cl) wt.alpha = clamp(0.25 + 0.75 * clamp(solo));
  for (const it of ions) it.alpha = clamp(0.25 + 0.75 * clamp(solo));
  drawWorld(stage, cam, ions, waters, t);
  // δ 이름표(주인공) — 가까이 볼 때만
  const wMain = waters.find(x => x.w === W1), sO = cam.P(wMain.p), at = Mo.waterAtoms(wMain.p, ...wMain.dir), sH1 = cam.P(at[1]), sH2 = cam.P(at[2]);
  const big = (1 - zout) * smooth((zin - 0.7) / 0.3);
  K.tagBox(stage, 'δ− 산소 쪽', sO[0], sO[1] - 150, {alpha: big * neg, color: '#4F86C6'});
  // 두 δ+ 는 각 수소가 있는 쪽 바깥으로 — 분자가 돌아 수소의 좌우가 바뀌어도 서로 붙지 않게
  const sd = Math.sign(sH1[0] - sH2[0]) || -1;
  K.tagBox(stage, 'δ+', sH1[0] + sd * 80, sH1[1] + 95, {alpha: big * pos, color: '#F2A060'});
  K.tagBox(stage, 'δ+', sH2[0] - sd * 80, sH2[1] + 95, {alpha: big * pos, color: '#F2A060'});
  K.tagBox(stage, '수소 쪽', 540, sH1[1] + 170, {alpha: big * pos, color: '#F2A060'});
  // 닿는 쪽(먼 화면)
  if (zout > 0.5) {
    for (const k of ['na', 'cl']) { const q = k === 'na' ? qNa : qCl, s = cam.P(dockPos(k)); K.tracer(c, s[0], s[1], 38, q * 0.9, k === 'na' ? Mo.COL.Na : Mo.COL.Cl); }
    const sNa = cam.P(dockPos('na')), sCl = cam.P(dockPos('cl'));
    K.tagBox(stage, 'Na⁺ ← 산소 쪽', sNa[0] - 120, sNa[1] - 90, {alpha: fadeIn(t, pl.dockNa[1], 0.3), color: Mo.COL.Na});
    K.tagBox(stage, 'Cl⁻ ← 수소 쪽', sCl[0] + 110, sCl[1] - 110, {alpha: fadeIn(t, pl.dockCl[1], 0.3), color: Mo.COL.Cl});
  }
  K.headList(stage, t, [[pl.wa0, '물 분자 H₂O', '두 끝의 전하가 조금 다르다'], [pl.waOut[0], '반대 전하끼리 끌림', 'Na⁺ 에는 산소 쪽, Cl⁻ 에는 수소 쪽']]);
  K.topNotes(stage, 'δ+ · δ− = 부분 전하(설명 모형)', 1);
  Mo.scaleBar(stage, cam, 90, 1204, zout > 0.5 || zin < 0.5 ? 10 : 1, zout > 0.5 || zin < 0.5 ? '1 nm' : '0.1 nm');
}
function nearestW(p, skip = []) {
  const B = SIM().BAL, F0 = B.frames[0]; let best = -1, bd = 1e9;
  for (let w = 0; w < B.NW; w++) { if (skip.includes(w)) continue; const d = Math.hypot(F0.wp[3 * w] - p[0], F0.wp[3 * w + 1] - p[1], F0.wp[3 * w + 2] - p[2]); if (d < bd) { bd = d; best = w; } }
  return best;
}

// ---------------------------------------------------------------------------------------------------
// essence — 핵심 명제. 같은 결정을 빨리 감기: 꼭짓점 Cl⁻ 이 먼저 떨어지고 껍질에 싸여 퍼진다(계산한 모형).
// ---------------------------------------------------------------------------------------------------
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, B = SIM().BAL, f = (t - pl.es0) * ESS_SPS / B.stride;
  const {ions, waters, S} = simItems(B, f, t);
  drawWorld(stage, CAM_LAT, ions, waters, t, {waterAlpha: 0.7, waterDim: 0.22});
  const i = ION_CORNER, pp = [S.ip[3 * i], S.ip[3 * i + 1], S.ip[3 * i + 2]], s = CAM_LAT.P(pp);
  K.tracer(c, s[0], s[1], 30, fadeIn(t, pl.es0 + 0.2, 0.3) * (S.st[i] === 0 ? 0.6 : 1));
  K.head(stage, '소금이 녹는 것은', '물 분자가 이온을 떼어 감싸 데려가는 일', 1, 1);
  K.topNotes(stage, '빨리 감기 · 계산한 모형', 1);
  Mo.scaleBar(stage, CAM_LAT, 90, 1204, 10, '1 nm');
}

// ---------------------------------------------------------------------------------------------------
// corner — 이웃 수(꼭짓점 3 · 모서리 4 · 면 5 · 안쪽 6), 꼭짓점 Cl⁻ 의 끈이 하나씩 끊어짐
// ---------------------------------------------------------------------------------------------------
const OUT_DIR = norm([0.75, 0.62, 0.22]);
function cornerOffset(pl, t) {
  // 끊길 때마다 조금씩 밖으로(0 → 0.3 → 0.7 → 1.4 Å), 그 뒤 껍질과 함께 멀어짐
  const d = 0.3 * smooth((t - pl.cuts[0]) / 0.3) + 0.4 * smooth((t - pl.cuts[1]) / 0.3) + 0.7 * smooth((t - pl.cuts[2]) / 0.35)
    + 3.2 * easeInOut(clamp((t - pl.away[0]) / Math.max(0.5, pl.away[1] - pl.away[0])));
  return mul(OUT_DIR, d);
}
// 당기는 물 분자 셋 + 나중에 더해지는 셋(껍질 6) — Cl⁻ 둘레 수화 거리 3.15 Å 의 여섯 방향(바깥쪽부터)
const SHELL_DIRS = [norm([1, 0.25, 0.35]), norm([0.25, 1, 0.3]), norm([0.6, 0.55, 0.9]), norm([0.7, 0.6, -0.9]), norm([-0.4, 0.9, -0.2]), norm([0.95, -0.35, -0.1])];
const SHELL_W = (() => { const B = SIM().BAL, used = [W1]; return SHELL_DIRS.map(d => { const w = nearestW(add(CORNER, mul(d, 5.2)), used); used.push(w); return w; }); })();
const NA_SHELL_DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => norm(add(v, [0.12, 0.08, 0.05])));
function cornerWorld(pl, t, o = {}) {
  const B = SIM().BAL, F0 = B.frames[0], corner0 = [F0.ip[3 * ION_CORNER], F0.ip[3 * ION_CORNER + 1], F0.ip[3 * ION_CORNER + 2]];
  const cp = add(corner0, cornerOffset(pl, t)), over = {[ION_CORNER]: add(cp, o.extra || [0, 0, 0])};
  if (o.na) over[ION_NA2] = o.na;
  const wr = frozenWorld(t, pl.co0, over, {skipW: new Set([...SHELL_W, ...(o.naW || [])])});
  // 껍질 물 분자: 처음 자리 → 이온 둘레 3.15 Å(수소 쪽이 안으로)
  const ionP = over[ION_CORNER];
  SHELL_W.forEach((w, k) => {
    const q = k < 3 ? prog(t, pl.tug[0] + 0.15 * k, pl.tug[1] + 0.15 * k) : prog(t, pl.wrap[0] + (pl.wrap[1] - pl.wrap[0]) * (0.25 + 0.22 * (k - 3)), pl.wrap[0] + (pl.wrap[1] - pl.wrap[0]) * (0.45 + 0.22 * (k - 3)));
    const home = [F0.wp[3 * w], F0.wp[3 * w + 1], F0.wp[3 * w + 2]], tgt = add(ionP, mul(SHELL_DIRS[k], 3.15 + 0.08 * Math.sin(3 * t + k)));
    const p = Mo.lerp3(home, tgt, q);
    wr.waters.push({w, p, dir: Mo.blendDir(waterDir(w, p, t, []), Mo.dipoleToAnion(p, ionP), smooth(q * 1.3)), tug: k < 3, keep: true});
  });
  return {...wr, ionP};
}
function corner(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, B = SIM().BAL, {ions, waters, ionP} = cornerWorld(pl, t);
  for (const it of ions) if (it.i === ION_CORNER) it.dim = 0;
  // 이웃 수 딱지: 꼭짓점 3, 모서리 4, 면 5(앞 층)
  const badge = fadeIn(t, pl.badges, 0.4) * (1 - fadeIn(t, pl.tug[0], 0.4));
  for (const it of ions) if (it.i !== ION_CORNER) it.dim = zDim(it.p[2]) + 0.3 * fadeIn(t, pl.corner, 0.4);
  for (const wt of waters) if (wt.tug !== undefined) wt.keep = true;
  drawWorld(stage, CAM_CORNER, ions, waters, t, {focus: {p: ionP, r0: 2.5, r1: 6, min: 0.1}, waterDim: 0.25});
  const F0 = B.frames[0], at = (i, j, k) => { const n = ionIdx(i, j, k); return CAM_CORNER.P([F0.ip[3 * n], F0.ip[3 * n + 1], F0.ip[3 * n + 2]]); };
  [[at(16, 9, 2), '모서리 4'], [at(19, 6, 2), '모서리 4'], [at(16, 6, 2), '면 5']].forEach(([s, lab]) => K.tagBox(stage, lab, s[0], s[1] - 58, {alpha: badge, size: 24}));
  const sC = CAM_CORNER.P(ionP);
  K.tagBox(stage, '꼭짓점 3', sC[0] + 40, sC[1] - 80, {alpha: Math.max(badge, fadeIn(t, pl.corner, 0.3) * (1 - fadeIn(t, pl.cuts[0], 0.3))), size: 24, color: PAL.warm});
  // 꼭짓점 이온의 이웃 끈 셋 — 하나씩 끊김
  NB_CORNER.forEach((n, k) => {
    const q = [F0.ip[3 * n], F0.ip[3 * n + 1], F0.ip[3 * n + 2]];
    Mo.link(stage, CAM_CORNER, ionP, q, {alpha: fadeIn(t, pl.corner, 0.3) * (1 - fadeIn(t, pl.cuts[k] + 0.5, 0.4)), broken: smooth((t - pl.cuts[k]) / 0.25), width: 5});
  });
  K.tracer(c, sC[0], sC[1], 32, fadeIn(t, pl.corner, 0.3));
  // 계기: 남은 이웃
  const left = 3 - pl.cuts.filter(x => t >= x).length;
  K.bigNumber(stage, `남은 이웃 ${left}`, 540, 1150, {size: 52, alpha: fadeIn(t, pl.tug[0], 0.3), color: left ? PAL.warmHi : PAL.coolHi});
  K.headList(stage, t, [[pl.co0, '이웃 수 = 붙들어 주는 반대 이온', '꼭짓점 3 · 모서리 4 · 면 5 · 안쪽 6'], [pl.tug[0], '흔들리는 물 분자가 당긴다', '끈이 하나씩 끊어진다']]);
  K.topNotes(stage, [`떨어지는 순서는 모형 · 분자 시뮬레이션 연구에 바탕`, `움직임은 실제보다 약 ${fmtSlow(SLOW_SPS)} 느리게(확산 빠르기 기준)`], 1);
}
const fmtSlow = sps => { const v = Mdl.slowFactor(sps); return v >= 1e8 ? `${Math.round(v / 1e8 / 10) * 10}억 배` : `${Math.round(v / 1e4)}만 배`; };

// ---------------------------------------------------------------------------------------------------
// shell — 수화 껍질: Cl⁻ 둘레 물 분자 여섯(수소 쪽이 안으로), Na⁺ 둘레 여섯(산소 쪽이 안으로), 퍼져 나감
// ---------------------------------------------------------------------------------------------------
const NA_W = (() => { const used = [W1, ...SHELL_W]; const B = SIM().BAL, F0 = B.frames[0], na0 = [F0.ip[3 * ION_NA2], F0.ip[3 * ION_NA2 + 1], F0.ip[3 * ION_NA2 + 2]];
  return NA_SHELL_DIRS.map(d => { const w = nearestW(add(na0, add(mul(d, 4.2), [1.5, 2.5, 0])), used); used.push(w); return w; }); })();
function shell(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, B = SIM().BAL, F0 = B.frames[0];
  const na0 = [F0.ip[3 * ION_NA2], F0.ip[3 * ION_NA2 + 1], F0.ip[3 * ION_NA2 + 2]];
  const naOut = easeInOut(clamp((t - pl.naWrap[0]) / 1.6)) * 2.6 + easeInOut(clamp((t - pl.drift[0]) / (pl.drift[1] - pl.drift[0]))) * 4.2;
  const naP = add(na0, mul(norm([0.25, 1, 0.15]), naOut));
  const drift = easeInOut(clamp((t - pl.drift[0]) / (pl.drift[1] - pl.drift[0]))) * 6.5;
  const wr = cornerWorld(pl, t, {extra: mul(OUT_DIR, drift), na: naP, naW: NA_W});
  // Na⁺ 껍질(산소 쪽이 안으로, 2.4 Å)
  NA_W.forEach((w, k) => {
    const q = prog(t, pl.naWrap[0] + 0.12 * k, pl.naWrap[1] + 0.12 * k);
    const home = [F0.wp[3 * w], F0.wp[3 * w + 1], F0.wp[3 * w + 2]], tgt = add(naP, mul(NA_SHELL_DIRS[k], 2.4));
    const pp = Mo.lerp3(home, tgt, q), dp = Mo.dipoleFromCation(pp, naP);
    wr.waters.push({w, p: pp, dir: Mo.blendDir(waterDir(w, pp, t, []), [dp, Mo.perp(dp)], smooth(q * 1.3)), keep: true});
  });
  const mid = Mo.lerp3(wr.ionP, naP, 0.5), camF = Mo.camera({...CAM_CORNER, k: 30, cx: 540, cy: 860, at: [mid[0], mid[1], Mdl.Z0 + D]});
  const cam = camLerp(CAM_CORNER, camF, smooth(clamp((t - pl.sh0) / 1.2)));
  drawWorld(stage, cam, wr.ions, wr.waters, t, {focus: {p: Mo.lerp3(wr.ionP, naP, 0.5), r0: 6, r1: 12, min: 0.12}, waterDim: 0.2});
  const sC = cam.P(wr.ionP), sN = cam.P(naP);
  K.dashedRing(c, sC[0], sC[1], (3.15 + 1.2) * cam.k, PAL.coolHi, fadeIn(t, pl.ring, 0.4) * 0.9);
  K.dashedRing(c, sN[0], sN[1], (2.4 + 1.0) * cam.k, PAL.warmHi, fadeIn(t, pl.naWrap[1], 0.4) * 0.9);
  K.tagBox(stage, 'Cl⁻ · 수소 쪽이 안으로', sC[0] + 60, sC[1] - (3.15 + 2.4) * cam.k, {alpha: fadeIn(t, pl.ring, 0.3), color: Mo.COL.Cl, size: 24});
  K.tagBox(stage, 'Na⁺ · 산소 쪽이 안으로', sN[0] - 60, sN[1] + (2.4 + 2.6) * cam.k, {alpha: fadeIn(t, pl.naWrap[1], 0.3), color: Mo.COL.Na, size: 24});
  // 계기: 껍질의 물 분자 수(그린 것을 센 값)
  const nCl = SHELL_W.filter((_, k) => t >= (k < 3 ? pl.tug[1] + 0.15 * k : pl.wrap[0] + (pl.wrap[1] - pl.wrap[0]) * (0.45 + 0.22 * (k - 3)))).length;
  K.bigNumber(stage, `껍질의 물 분자 ${nCl}`, 540, 1150, {size: 50, alpha: fadeIn(t, pl.sh0, 0.3) * (1 - fadeIn(t, pl.weak, 0.3)), color: PAL.coolHi});
  K.bigNumber(stage, '결정과의 끌림 ↓', 540, 1150, {size: 50, alpha: fadeIn(t, pl.weak, 0.3), color: PAL.warmHi});
  K.headList(stage, t, [[pl.sh0, '떨어진 이온을 물 분자가 둘러싼다', '수화(水和) 껍질'], [pl.weak, '껍질에 싸인 이온은', '곧바로 다시 붙지 않고 퍼져 나간다']]);
  K.topNotes(stage, ['수화(水和) 껍질 · 첫 껍질의 물 분자 5~6개', '물 분자는 계속 바뀜(모형)'], 1);
}

// ---------------------------------------------------------------------------------------------------
// energy — 떼어 낼 때 드는 에너지(773) > 감쌀 때 나오는 에너지(769): 모자란 4 kJ/mol 은 물의 열에서 → 물이 조금 차가워짐.
//          그래도 녹는 것은 흩어진 배치의 수가 훨씬 많아서(칸 16개에 이온 4개: 뭉친 9가지 · 흩어진 1,820가지)
// ---------------------------------------------------------------------------------------------------
const E_OUT = 773, E_IN = 769;
const WAYS = {cells: 16, n: 4, together: 9, all: 1820};       // C(16,4) = 1820, 2×2 로 뭉친 배치 = 3×3 = 9 (4×4 칸)
function energy(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  const part2 = fadeIn(t, pl.ways0 - 0.3, 0.5);
  // 위: 떨어진 이온 하나와 껍질(같은 세계, 천천히), 둘레의 물에서 들어오는 열(lit)
  const wr = cornerWorld(pl, t, {extra: mul(OUT_DIR, 6.5)});
  const cam = Mo.camera({...CAM_CORNER, k: 40, cx: 540, cy: 740, at: wr.ionP});
  withAlpha(c, 1 - part2, () => drawWorld(stage, cam, wr.ions, wr.waters, t, {yBot: 1000, focus: {p: wr.ionP, r0: 4.2, r1: 6.5, min: 0.06, ions: true}, waterDim: 0.25}));
  const sC = cam.P(wr.ionP);
  const hf = win(t, pl.heatFlow[0], pl.heatFlow[1], 0.4) * (1 - part2);
  for (let k = 0; k < 5; k++) { const ang = 6.283 * k / 5 + 0.4, ph = ((t - pl.heatFlow[0]) * 0.9 + k * 0.2) % 1, r0 = 190 - 60 * ph;
    K.heatArrow(stage, [[sC[0] + Math.cos(ang) * r0, sC[1] + Math.sin(ang) * r0], [sC[0] + Math.cos(ang) * (r0 - 50), sC[1] + Math.sin(ang) * (r0 - 50)]], hf * Math.sin(Math.PI * ph), 6); }
  // 계기: 에너지 막대 둘(같은 자)
  const bx = 150, bw = 640;
  K.plate(stage, 90, 1000, 900, 230, 1 - part2);
  K.hbar(stage, bx, 1068, bw, E_OUT * fadeIn(t, pl.barOut, 0.8), 800, PAL.warmHi, {label: '떼어 낼 때 드는 에너지', value: `${Math.round(E_OUT * fadeIn(t, pl.barOut, 0.8))}`, alpha: fadeIn(t, pl.barOut, 0.3) * (1 - part2)});
  K.hbar(stage, bx, 1160, bw, E_IN * fadeIn(t, pl.barIn, 0.8), 800, PAL.coolHi, {label: '물이 감싸며 내놓는 에너지', value: `${Math.round(E_IN * fadeIn(t, pl.barIn, 0.8))}`, alpha: fadeIn(t, pl.barIn, 0.3) * (1 - part2)});
  const dA = fadeIn(t, pl.diff, 0.3) * (1 - part2);
  if (dA > 0.01) withAlpha(c, dA, () => { const x0 = bx + bw * E_IN / 800, x1 = bx + bw * E_OUT / 800; rect(c, x0, 1052, Math.max(3, x1 - x0), 32, 2, PAL.warm); K.uText(stage, '차이 약 4', x1 + 70, 1112, {size: 26, weight: 700, color: PAL.warm, align: 'center', ...K.so}); });
  K.bigNumber(stage, '물이 조금 차가워짐', 540, 935, {size: 44, color: PAL.coolHi, alpha: fadeIn(t, pl.cool, 0.3) * (1 - part2)});
  // 둘째: 배치의 수
  if (part2 > 0.01) waysPanel(stage, t, pl, part2);
  K.headList(stage, t, [[pl.en0, '떼어 내는 에너지 > 감싸는 에너지', '모자란 만큼은 물의 열에서'], [pl.ways0 - 0.3, '그래도 녹는 까닭', '흩어지는 방법이 훨씬 많다']]);
  K.topNotes(stage, part2 < 0.5 ? '773 대 769 kJ/mol · 차이 약 4 kJ/mol' : "'흩어지는 방법의 수' = 엔트로피를 푼 설명 모형", 1);
}
/** 칸 16개(4 × 4)에 이온 넷: 왼쪽 = 뭉친 배치(2 × 2) 9가지를 돌아가며, 오른쪽 = 아무렇게나 1,820가지를 돌아가며(같은 걸음, 세는 수) */
function waysPanel(stage, t, pl, a) {
  const c = stage.ctx, cs = 82, gap = 6;
  const grid = (ox, oy, cells, col) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = ox + i * (cs + gap), y = oy + j * (cs + gap);
      rect(c, x, y, cs, cs, 6, rgba('#16161A', 0.9), rgba(PAL.border, 0.9), 1.5);
      if (cells.includes(j * 4 + i)) Mo.drawBall(c, x + cs / 2, y + cs / 2, 26, col);
    }
  };
  const k = Math.max(0, Math.floor((t - pl.ways1) / 0.09));         // 한 걸음 0.09초
  const tog = (() => { const m = k % WAYS.together, bx = m % 3, by = Math.floor(m / 3), s = by * 4 + bx; return [s, s + 1, s + 4, s + 5]; })();
  const all = (() => { const out = []; let x = (k * 7919 + 13) % WAYS.all;
    // x 번째 4-조합(사전 순서) → 칸 넷
    let v = 0; for (let n = 4; n > 0; n--) { while (binom(16 - v - 1, n - 1) <= x) { x -= binom(16 - v - 1, n - 1); v++; } out.push(v); v++; } return out; })();
  withAlpha(c, a, () => {
    grid(110, 640, tog, Mo.COL.Na); grid(600, 640, k > 0 ? all : [0, 1, 4, 5], Mo.COL.Na);
    stage.text('뭉쳐 있는 배치', 280, 1030, {size: 30, weight: 700, color: PAL.ink, align: 'center'});
    stage.text('흩어진 배치', 770, 1030, {size: 30, weight: 700, color: PAL.ink, align: 'center'});
  });
  K.bigNumber(stage, `${WAYS.together}가지`, 280, 1110, {size: 60, color: PAL.coolHi, alpha: a * fadeIn(t, pl.ways0 + 0.2, 0.3)});
  const shown = Math.min(WAYS.all, Math.round(WAYS.all * easeInOut(clamp((t - pl.ways1) / Math.max(0.5, pl.many + 0.6 - pl.ways1)))));
  K.bigNumber(stage, `${shown.toLocaleString('en-US')}가지`, 770, 1110, {size: 60, color: PAL.warmHi, alpha: a * fadeIn(t, pl.ways1, 0.3)});
  K.note(stage, '칸 16개에 이온 넷을 놓는 방법(모형)', 540, 1190, {alpha: a});
}
function binom(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }

// ---------------------------------------------------------------------------------------------------
// balance — 상자 전체(빨리 감기): 떨어짐과 다시 붙음, 녹은 양이 늘다가 36 근처에서 멈춤
// ---------------------------------------------------------------------------------------------------
const GA = {x: 110, y: 478, w: 470, h: 84};                     // 빠르기 그래프
const GB = {x: 700, y: 514, w: 260};                             // 녹은 양 막대
function balanceView(stage, t, pl, o = {}) {
  const c = stage.ctx, B = SIM().BAL, f = balFrame(pl, t), {ions, waters, S} = simItems(B, f, t);
  for (const it of ions) if (it.free) it.dim = 0;
  drawWorld(stage, CAM_BAL, ions, waters, t, {waterDim: 0.3, waterAlpha: 0.42});
  // 상자 테두리(바닥 = 유리컵 바닥)
  const a0 = CAM_BAL.P([0, 0, 0]), a1 = CAM_BAL.P([B.X, 0, 0]), a2 = CAM_BAL.P([B.X, B.Y, 0]), a3 = CAM_BAL.P([0, B.Y, 0]);
  withAlpha(c, 0.55, () => line(c, [[a3[0], a3[1]], [a0[0], a0[1]], [a1[0], a1[1]], [a2[0], a2[1]]], PAL.muted, 2));
  // 추적: 다시 붙는 이온
  const ra = pl.reattach;
  if (ra && o.track !== false) { const i = ra.ion, s = CAM_BAL.P([S.ip[3 * i], S.ip[3 * i + 1], S.ip[3 * i + 2]]); K.tracer(c, s[0], s[1], 22, win(t, pl.again - 0.2, ra.t + 0.9, 0.3), PAL.cool); }
  return {f, S};
}
function gaugesPanel(stage, t, pl, f, a = 1) {
  const G = pl.balG, sm = pl.balSmooth, n = G.g.length, upto = f / (n - 1);
  K.plate(stage, GA.x - 30, GA.y - 22, 920, 140, a);
  const ra = fadeIn(t, pl.rates, 0.4) * a;
  // 빠르기(겉 이온 100개당, 같은 자)
  const vmax = Math.max(...G.off) * 1.15;
  K.graph(stage, GA, [{v: G.off, color: PAL.warmHi, upto, label: '떨어짐', labelDy: -14}, {v: G.on, color: PAL.coolHi, upto, label: '다시 붙음', labelDy: 14}], [0, vmax], {alpha: ra});
  K.note(stage, '빠르기 · 온도·겉넓이가 같을 때', GA.x + GA.w / 2, GA.y + GA.h + 22, {alpha: ra, size: 24});
  // 녹은 양(g / 물 100 g)
  const g = sm[Math.min(n - 1, Math.round(f))];
  K.hbar(stage, GB.x, GB.y, GB.w, g, 45, PAL.ink, {label: '녹은 양(물 100 g 에)', value: `${g.toFixed(0)} g`, alpha: a});
  const xs = GB.x + GB.w * 36 / 45;
  withAlpha(stage.ctx, a * fadeIn(t, pl.eq - 0.4, 0.4), () => { line(stage.ctx, [[xs, GB.y - 22], [xs, GB.y + 22]], PAL.warm, 3, {dash: [5, 4]}); });
  K.note(stage, '36 g = 20~25 °C 물 100 g 기준', GB.x + GB.w / 2, GB.y + 44, {alpha: a * fadeIn(t, pl.eq - 0.4, 0.4), size: 24});
}
function balance(stage, t, p, ctx) {
  const pl = P(ctx), {f, S} = balanceView(stage, t, pl);
  gaugesPanel(stage, t, pl, f, fadeIn(t, pl.ba0 + 0.3, 0.4));
  // 이온쌍 : 물 분자(센 값)
  const B = SIM().BAL; let nf = 0; for (let i = 0; i < B.NI; i++) if (S.st[i] === 1) nf++;
  const ratio = B.NW / Math.max(1, nf / 2);
  K.bigNumber(stage, `녹은 이온쌍 1 : 물 분자 ${ratio.toFixed(1)}`, 540, 1218, {size: 34, color: PAL.ink, alpha: fadeIn(t, pl.v36 - 0.2, 0.3)});
  K.tagBox(stage, '포화', 540, 660, {alpha: fadeIn(t, pl.satLab, 0.3), size: 40, color: PAL.warm});
  K.headList(stage, t, [[pl.ba0, '녹은 이온도', '결정에 다시 붙는다'], [pl.rates, '녹은 이온이 많을수록', '다시 붙는 빠르기 ↑'], [pl.eq, '두 빠르기가 같아지면', '녹은 양이 늘지 않는다 — 포화']]);
  K.note(stage, '빨리 감기 · 계산한 모형', 820, 584, {alpha: 1, size: 24});
}

// ---------------------------------------------------------------------------------------------------
// conditions — 알갱이 둘레의 짙은 층(확산층 모형): 가만히 ↔ 저음, 그리고 데움(실제 용해도 점)
// ---------------------------------------------------------------------------------------------------
const CP = [{cx: 290, label: '가만히'}, {cx: 790, label: '저음'}];
const COND_MAG = 25;
function grainHalo(stage, cx, cy, s, layer, flow, a, ph) {
  const c = stage.ctx, R0 = s * 0.72, R1 = R0 + 120 * layer;
  withAlpha(c, a, () => {
    for (let k = 10; k >= 1; k--) {             // 짙기 = 포화 짙기 × e^{−거리/δ}(모형) — 겹친 원으로 칠함
      const r = R0 + (R1 - R0) * k / 10, q = Math.exp(-3 * k / 10);
      c.save(); c.translate(cx + flow * (r - R0) * 0.9, cy - (r - R0) * 0.15);
      c.beginPath(); c.ellipse(0, 0, r * (1 + flow * 0.6), r * 0.75, 0, 0, 6.283); c.fillStyle = rgba('#3F78B0', 0.07); c.fill(); c.restore(); void q;
    }
  });
  cubeAt(c, cx, cy, s, a, 0.05);
  if (flow > 0) for (let k = 0; k < 4; k++) { const y = cy - 120 + k * 50, x = cx - 180 + ((ph * 180 + k * 60) % 360); withAlpha(c, a * 0.8, () => K.arrow(c, [x, y], [x + 50, y - 4], PAL.muted, 3)); }
}
function conditions(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, a0 = fadeIn(t, pl.cd0, 0.4);
  const hot = fadeIn(t, pl.heatUp - 0.2, 0.5);
  const tt = clamp((t - pl.stir + 0.4) / 5.5) * 4;                   // 모형 시간(눈금 없음)
  const tauStill = 1.6, tauStir = tauStill * Mdl.LAYER.stir / Mdl.LAYER.still, tauHot = tauStill / Mdl.HOT_D;
  const g = (tau, cs) => cs * (1 - Math.exp(-tt / tau));
  const ph = (t - pl.cd0) * 0.7;
  // 알갱이 둘(정제 소금 0.5 mm 를 실물 대비 25 배)
  const s = 0.5e-3 * COND_MAG / (Mo.PHONE_W_M / 1080);
  const shrink = (tau) => 1 - 0.3 * (1 - Math.exp(-tt / tau));
  grainHalo(stage, CP[0].cx, 860, s * Math.cbrt(shrink(tauStill)), Mdl.LAYER.still, 0, a0, ph);
  const right = hot > 0.5 ? {tau: tauHot, layer: Mdl.LAYER.still * 0.8, flow: 0} : {tau: tauStir, layer: Mdl.LAYER.stir, flow: 1};
  grainHalo(stage, CP[1].cx, 860, s * Math.cbrt(shrink(right.tau)), right.layer, right.flow * fadeIn(t, pl.stir, 0.4), a0, ph);
  // 데우는 판(달궈진 것 — lit)
  if (hot > 0.01) { rect(c, CP[1].cx - 170, 1052, 340, 20, 4, '#3B3A3E'); lit(stage, cc => { cc.save(); cc.globalAlpha *= hot; rect(cc, CP[1].cx - 160, 1056, 320, 7, 3, '#FF6A2A'); rect(cc, CP[1].cx - 160, 1058, 320, 3, 2, mix('#FF6A2A', '#FFFFFF', 0.5)); cc.restore(); }, {gain: 0.5});
    for (let k = 0; k < 3; k++) { const q = ((t - pl.heatUp) * 0.8 + k / 3) % 1; K.heatArrow(stage, [[CP[1].cx - 80 + 80 * k, 1040 - 60 * q], [CP[1].cx - 80 + 80 * k, 1000 - 60 * q]], hot * Math.sin(Math.PI * q) * 0.8, 6); } }
  K.bigNumber(stage, CP[0].label, CP[0].cx, 680, {size: 44, color: PAL.coolHi, alpha: a0});
  K.bigNumber(stage, hot > 0.5 ? '데움(100 °C)' : CP[1].label, CP[1].cx, 680, {size: 44, color: PAL.warmHi, alpha: a0});
  // 계기: 녹은 양-시간(같은 자), 데운 뒤에는 용해도-온도(실제 값)
  const G1 = {x: 120, y: 1112, w: 360, h: 100};
  K.plate(stage, 90, 1086, 920, 150, a0);
  const n = 120, vS = Float32Array.from({length: n}, (_, i) => 36 * (1 - Math.exp(-(i / (n - 1)) * 4 / tauStill)));
  const vR = Float32Array.from({length: n}, (_, i) => (hot > 0.5 ? 39 : 36) * (1 - Math.exp(-(i / (n - 1)) * 4 / right.tau)));
  K.graph(stage, G1, [{v: vS, color: PAL.coolHi, upto: tt / 4, label: ''}, {v: vR, color: PAL.warmHi, upto: tt / 4, dot: true}], [0, 45], {alpha: a0, hlines: [{v: 36, color: PAL.line, label: hot > 0.5 ? '' : '36'}].concat(hot > 0.5 ? [{v: 39, color: PAL.warm, label: '39'}] : [])});
  K.note(stage, '녹은 양(g / 물 100 g) · 시간(모형)', G1.x + G1.w / 2, G1.y - 14, {alpha: a0, size: 24});
  solChart(stage, t, pl, a0 * hot);
  K.note(stage, '저어도 녹는 양의 끝은 그대로 · 빨라질 뿐', 780, 1150, {alpha: a0 * (1 - hot), size: 26, color: PAL.ink});
  K.headList(stage, t, [[pl.cd0, '저으면', '알갱이 둘레의 짙은 층이 얇아진다'], [pl.heatUp - 0.2, '데우면 빨라지지만', '녹는 양은 조금만 는다']]);
  K.topNotes(stage, hot > 0.5 ? '100 °C 39.0 g · 실제 측정값' : '짙은 층 = 녹은 이온이 몰린 곳(모형)', a0);
}
function solChart(stage, t, pl, a) {
  if (a <= 0.01) return;
  const r = {x: 590, y: 1112, w: 330, h: 100}, c = stage.ctx, X = T => r.x + r.w * T / 100, Y = v => r.y + r.h - r.h * (v - 30) / 15;
  withAlpha(c, a, () => {
    line(c, [[r.x, r.y + r.h], [r.x + r.w, r.y + r.h]], PAL.muted, 2); line(c, [[r.x, r.y], [r.x, r.y + r.h]], PAL.muted, 2);
    line(c, Mdl.SOL.map(([T, v]) => [X(T), Y(v)]), PAL.line, 2, {dash: [6, 5]});
    for (const [T, v] of Mdl.SOL) circle(c, X(T), Y(v), 6, PAL.ink);
    const Tm = lerp(25, 100, prog(t, pl.fastH, pl.v39)); circle(c, X(Tm), Y(Mdl.solAt(Tm)), 9, PAL.warm);
    stage.text(`${Math.round(Tm)} °C · ${Mdl.solAt(Tm).toFixed(1)} g`, r.x + r.w / 2, r.y - 14, {size: 24, weight: 700, color: PAL.warmHi, align: 'center'});
    stage.text('0', X(0), r.y + r.h + 20, {size: 22, color: PAL.muted, align: 'center'}); stage.text('100 °C', X(100), r.y + r.h + 20, {size: 22, color: PAL.muted, align: 'center'});
  });
}

// ---------------------------------------------------------------------------------------------------
// close — 포화한 상자에서도 떨어짐·붙음이 이어진다 → 결론
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), {f} = balanceView(stage, t, pl, {track: false});
  const fin = fadeIn(t, pl.endText, 0.5);
  gaugesPanel(stage, t, pl, f, 1 - fin);
  K.headList(stage, t, [[pl.cl0, '36 g 에서 멈추는 까닭', '떨어짐 = 다시 붙음']], 1 - fin);
  K.closing(stage, fin, fadeIn(t, pl.endText + 0.4, 0.5));
}

export const scenes = {hook, glass, zoom, lattice, water, essence, corner, shell, energy, balance, conditions, close};
