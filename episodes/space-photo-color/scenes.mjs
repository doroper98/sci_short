// 98 우주 사진의 색은 진짜 색일까 — 장면. 시각은 모두 plan.mjs(같은 시계), 그림·값은 모두 model.mjs(한 자)에서 온다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 판이 갈라지고(필터마다 흑백) 색이 입혀져 겹친다, 빛 알갱이가 픽셀에
// 떨어져 수가 오른다, 필터가 바뀌면 같은 별의 값이 바뀐다, 먼지가 늘면 짧은 파장 값부터 줄어든다. 빛나는 것(lit)은 별빛·빛 알갱이뿐.
// 질감 층(film, 2026-11-22): 밝은 곳의 자리 = 사진 판(무대) 가운데.
// 위쪽 280 px 규칙(2026-12-08): 머리글·쪽지·포스터 글은 모두 y 280 아래(kit.TOP, NOTE_Y).
import * as K from './kit.mjs';
import * as Mdl from './model.mjs';
import {plan, GRID, GRID_VALS, GRID_SRC, PIX_A, pixB, countAt, FLIGHT_SEC} from './plan.mjs';
const {PAL, PL, PLH, W, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, mix, rgba} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.41}};
const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const NOTE_Y = 466;
function topNote(stage, s, a = 1) {
  if (a <= 0.01) return;
  const L = Array.isArray(s) ? s : [s];
  L.forEach((x, i) => K.note(stage, x, 540, NOTE_Y - (L.length - 1) * 15 + i * 30, {alpha: a}));
}

// 판 위 자리(모형에서 찾은 점) — 먼지 적음 · 많이 지남 · 가장 두꺼움
const SPOTS = (() => {
  let low = null, mid = null, thick = null;
  for (let j = 8; j < 92; j++) for (let i = 8; i < 92; i++) {
    const u = i / 100, v = j / 100, a = Mdl.a2Map(u, v);
    if (a < 0.3 && (!low || Math.abs(u - 0.75) + Math.abs(v - 0.2) < Math.abs(low.u - 0.75) + Math.abs(low.v - 0.2))) low = {u, v, a};
    if (Math.abs(a - 2.5) < 0.08 && (!mid || Math.abs(u - 0.5) + Math.abs(v - 0.52) < Math.abs(mid.u - 0.5) + Math.abs(mid.v - 0.52))) mid = {u, v, a};
    if (!thick || a > thick.a) thick = {u, v, a};
  }
  return {low, mid, thick};
})();
const A2_THICK = Math.min(7, SPOTS.thick.a);
const TR = Mdl.TRACK;
const TR_LUM = 1.6;                                      // 견본·막대용 밝기(같은 늘이기, 별 하나)
const SPEC_PEAK = Math.max(...Mdl.spectrum(TR.T, 0).map(p => p[1]));
const SPEC_PEAK_TR = Math.max(...Mdl.spectrum(TR.T, TR.a2).map(p => p[1]));

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 합성 판 → 흑백 판 다섯(갈라짐) → 배정 색 → 다시 겹쳐 합성 판
// ---------------------------------------------------------------------------------------------------
const HOOK_SLOTS = K.gridSlots(540, 905, 344, 10);
function plateFan(stage, t, from, slots, tints, mergeT, o = {}) {
  // from(사각형) → slots(격자) → (tints 시각에 색) → mergeT 동안 from 으로 돌아와 더하기 → 합성 판
  const sp = o.split ? prog(t, o.split[0], o.split[1]) : 1, mg = prog(t, mergeT[0], mergeT[1]);
  const compA = o.split ? 1 - smooth(clamp((t - o.split[0]) / ((o.split[1] - o.split[0]) * 0.6))) : 0;
  if (compA > 0.01) K.plateImage(stage, Mdl.COMPOSITE, from, {alpha: compA, gain: 0.45});
  if (mg > 0.01) withAlpha(stage.ctx, mg, () => rect(stage.ctx, from.x, from.y, from.w, from.h, 0, PAL.plate));
  Mdl.USED.forEach((n, i) => {
    const r0 = K.lerpRect(from, slots[i], sp), r = K.lerpRect(r0, from, mg), k = smooth((t - tints[i]) / 0.25);
    if (mg < 0.02) K.filterPlate(stage, n, r, {alpha: (o.split ? smooth(sp * 3) : 1) * (o.alpha ?? 1), tint: k, label: sp > 0.9});
    else K.plateImage(stage, Mdl.TINT[n], r, {alpha: lerp(1, Mdl.ASSIGN[n] === 'G' ? 1 : 0.5, mg), op: 'lighter'});
  });
  const fin = smooth((t - mergeT[1]) / 0.35);
  if (fin > 0.01) K.plateImage(stage, Mdl.COMPOSITE, from, {alpha: fin, gain: 0.45});
  if (mg > 0.01 || fin > 0.01) K.frameRect(stage, from, Math.max(mg, fin));
}
function hook(stage, t, p, ctx) {
  const pl = P(ctx), q = prog(t, pl.morph[0], pl.morph[1]);
  if (t < pl.split[0]) K.plateImage(stage, Mdl.COMPOSITE, PLH, {gain: 0.45});
  else plateFan(stage, t, PLH, HOOK_SLOTS, pl.hookTint, pl.merge, {split: pl.split});
  K.frameRect(stage, PLH, t < pl.split[0] ? 1 : 0);
  // 추적할 별(포스터가 줄어들 때 나타남)
  const [sx, sy] = K.onPlate(PLH, TR.u, TR.v);
  K.tracer(stage.ctx, sx, sy, 20, smooth((t - pl.merge[1] - 0.8) / 0.5));
  K.note(stage, K.MODEL_NOTE, 540, PLH.y + PLH.h + 28);
  K.posterTitle(stage, q);
}

// ---------------------------------------------------------------------------------------------------
// release — 모자이크 칸 28개가 한 줄씩 찍히고(실제 약 10시간), 별을 센다
// ---------------------------------------------------------------------------------------------------
const koCount = n => n >= 1e8 ? `${Math.floor(n / 1e8)}억 ${Math.floor(n % 1e8 / 1e4).toLocaleString('en-US')}만` : n >= 1e4 ? `${Math.floor(n / 1e4).toLocaleString('en-US')}만` : `${Math.floor(n)}`;
const STAR_U = Mdl.STARS.filter(s => !s.fg).map(s => s.u).sort((a, b) => a - b);
const fracLeft = u => { let lo = 0, hi = STAR_U.length; while (lo < hi) { const m = (lo + hi) >> 1; if (STAR_U[m] < u) lo = m + 1; else hi = m; } return lo / STAR_U.length; };
function release(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, mv = prog(t, pl.rel0, pl.rel0 + 0.6), r = K.lerpRect(PLH, PL, mv);
  K.headList(stage, t, [[pl.rel0, '2026년 12월 · NASA', '로먼 우주망원경의 첫 사진']]);
  // 시작: 앞 장면의 판이 비워진다(처음 상태로)
  const clear = 1 - smooth((t - pl.rel0) / 0.35);
  if (clear > 0.01) K.plateImage(stage, Mdl.COMPOSITE, r, {alpha: clear, gain: 0.45});
  rect(c, r.x, r.y, r.w, r.h, 0, rgba(PAL.plate, 0.9));
  const cols = 7, rows = 4, tw = r.w / cols, th = r.h / rows, sw = Mdl.PW / cols, sh = Mdl.PH / rows;
  for (let i = 0; i < 28; i++) {
    const a = smooth((t - pl.tiles[i]) / 0.18); if (a <= 0.01) continue;
    const cx = i % cols, cy = Math.floor(i / cols);
    K.plateImage(stage, Mdl.COMPOSITE, {x: r.x + cx * tw, y: r.y + cy * th, w: tw, h: th}, {alpha: a, src: [cx * sw, cy * sh, sw, sh], gain: 0.45});
  }
  withAlpha(c, 0.55 * (1 - smooth((t - pl.tiles[27] - 0.5) / 0.6)), () => {
    for (let i = 1; i < cols; i++) line(c, [[r.x + i * tw, r.y], [r.x + i * tw, r.y + r.h]], PAL.border, 1.5);
    for (let j = 1; j < rows; j++) line(c, [[r.x, r.y + j * th], [r.x + r.w, r.y + j * th]], PAL.border, 1.5);
  });
  K.frameRect(stage, r);
  // 지금 찍히는 칸(난색 고리 대신 테두리)
  const cur = pl.tiles.findIndex(x => x > t) - 1;
  if (cur >= 0 && t < pl.tiles[27] + 0.3) withAlpha(c, 1, () => rect(c, r.x + (cur % cols) * tw, r.y + Math.floor(cur / cols) * th, tw, th, 0, null, PAL.warm, 3));
  const dur = pl.tiles[27] - pl.tiles[0];
  K.note(stage, `시야 28개 · 실제 약 10시간 → ${dur.toFixed(0)}초로`, 540, PL.y + PL.h + 34, {alpha: K.win(t, pl.tiles[0] - 0.3, pl.galaxy - 0.2)});
  // 이름의 유래(칩)
  topNote(stage, '낸시 그레이스 로먼 · 허블의 어머니(NASA 첫 천문학 책임자)', K.win(t, pl.roman, pl.galaxy - 0.3));
  topNote(stage, '약 100억 픽셀 · 별 3억 개 이상 · NASA 발표(2026-12-07)', K.fadeIn(t, pl.galaxy));
  // 큰 숫자: 픽셀, 별(세는 줄이 지나간 만큼 — 별 목록의 비율 × 3억)
  const aPix = K.fadeIn(t, pl.pix);
  const sq = prog(t, pl.scan[0], pl.scan[1]);
  if (t > pl.scan[0] && sq < 1) {
    const x = r.x + r.w * sq;
    withAlpha(c, 1 - smooth((sq - 0.95) / 0.05), () => { line(c, [[x, r.y - 6], [x, r.y + r.h + 6]], 'rgba(8,8,10,0.8)', 6); line(c, [[x, r.y - 6], [x, r.y + r.h + 6]], PAL.warm, 3); });
  }
  const n = 3e8 * fracLeft(sq);
  K.bigNumber(stage, '약 100억 픽셀', 300, 1140, {alpha: aPix, size: 58, color: PAL.ink});
  K.bigNumber(stage, t < pl.scan[0] ? '별 0' : sq >= 1 ? '별 3억 개 이상' : `별 ${koCount(n)}`, 780, 1140, {alpha: K.fadeIn(t, pl.scan[0]), size: 58});
}

// ---------------------------------------------------------------------------------------------------
// detector — 확대: 판의 작은 칸 → 픽셀 격자. 빛 알갱이가 떨어진 만큼 수가 오르고, 수가 회색이 된다
// ---------------------------------------------------------------------------------------------------
const GR = {x: 180, y: 580, w: 720, h: 450};
const cellR = k => ({x: GR.x + (k % GRID.cols) * GR.w / GRID.cols, y: GR.y + Math.floor(k / GRID.cols) * GR.h / GRID.rows, w: GR.w / GRID.cols, h: GR.h / GRID.rows});
function detector(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, z = prog(t, pl.zoom[0], pl.zoom[1]);
  K.headList(stage, t, [[pl.det0, '검출기', '픽셀은 빛의 양만 센다']]);
  // 판 → 확대(같은 자리)
  const full = [0, 0, Mdl.PW, Mdl.PH], src = full.map((v, i) => lerp(v, GRID_SRC[i], z)), r = K.lerpRect(PL, GR, z);
  const colA = 1 - smooth((t - pl.zoom[1]) / 0.5);
  if (colA > 0.01) K.plateImage(stage, Mdl.COMPOSITE, r, {alpha: colA, src, gain: 0.45 * (1 - z)});
  if (z < 1) {   // 확대할 자리 표시
    const [x0, y0] = K.onPlate(PL, GRID_SRC[0] / Mdl.PW, GRID_SRC[1] / Mdl.PH), [x1, y1] = K.onPlate(PL, (GRID_SRC[0] + GRID_SRC[2]) / Mdl.PW, (GRID_SRC[1] + GRID_SRC[3]) / Mdl.PH);
    withAlpha(c, (1 - z) * K.fadeIn(t, pl.det0, 0.2), () => rect(c, x0, y0, x1 - x0, y1 - y0, 0, null, PAL.warm, 3));
  }
  const ga = smooth((t - pl.zoom[1] + 0.2) / 0.4);
  if (ga > 0.01) {
    const fin = Math.max(...GRID_VALS.map((_, k) => countAt(pl, k, pl.photons1))) || 1, gq = smooth((t - pl.toGray[0]) / (pl.toGray[1] - pl.toGray[0]));
    for (let k = 0; k < GRID_VALS.length; k++) {
      const cr = cellR(k), n = countAt(pl, k, t), g = Math.round(200 * Math.pow(n / fin, 0.7));
      withAlpha(c, ga, () => rect(c, cr.x, cr.y, cr.w, cr.h, 0, `rgb(${g},${g},${g})`, PAL.border, 1.5));
    }
    if (gq > 0.01) K.plateImage(stage, Mdl.GRAY.F213, GR, {alpha: gq * 0.85, src: GRID_SRC});
    // 수(무채색 글자) — 모든 픽셀, 별 픽셀(A)과 어두운 픽셀(B)은 굵게
    for (let k = 0; k < GRID_VALS.length; k++) {
      const cr = cellR(k), n = countAt(pl, k, t), hi = k === PIX_A || k === pixB(pl);
      const g = Math.round(200 * Math.pow(n / fin, 0.7)), ink = g > 120 ? '#111114' : PAL.ink;
      withAlpha(c, ga * (1 - gq * 0.9), () => stage.text(String(n), cr.x + cr.w / 2, cr.y + cr.h / 2 + 2, {size: hi ? 32 : 24, weight: hi ? 700 : 500, color: ink, align: 'center'}));
    }
    const a = cellR(PIX_A), b = cellR(pixB(pl));
    withAlpha(c, ga * K.fadeIn(t, pl.bigN), () => rect(c, a.x + 2, a.y + 2, a.w - 4, a.h - 4, 0, null, PAL.warm, 4));
    withAlpha(c, ga * K.fadeIn(t, pl.smallN), () => rect(c, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 0, null, PAL.cool, 4));
    K.frameRect(stage, GR, ga);
  }
  // 빛 알갱이(신호): 떨어지는 동안만, 픽셀에 닿으면 수가 하나 오른다
  for (const e of pl.photons) {
    if (e.start > t) break;
    if (t >= e.land) continue;
    const cr = cellR(e.k), q = (t - e.start) / FLIGHT_SEC, x = cr.x + cr.w * (0.5 + e.dx), y = lerp(GR.y - 70, cr.y + cr.h / 2, q);
    K.photon(stage, x, y, smooth(q * 4), 5);
  }
  topNote(stage, '빛 알갱이를 느리게 그림 · 수는 모형 계산', K.fadeIn(t, pl.photons0));
  K.note(stage, '별이 있는 픽셀은 큰 수, 빈 하늘은 작은 수', 540, GR.y + GR.h + 40, {alpha: K.fadeIn(t, pl.smallN) * ga});
}

// ---------------------------------------------------------------------------------------------------
// essence — 흑백 판 다섯 → 사람이 정한 규칙으로 색 → 겹침
// ---------------------------------------------------------------------------------------------------
const MID_SLOTS = K.gridSlots(540, 800, 240, 26);
const deckRect = i => ({x: 300 + i * 22, y: 600 + i * 22, w: 400, h: 400 * Mdl.PH / Mdl.PW});
function deck(stage, t, tFan, tTints, tMerge, aIn = 1) {
  const fan = prog(t, tFan[0], tFan[1]), mg = prog(t, tMerge[0], tMerge[1]), c = stage.ctx;
  if (mg > 0.01) withAlpha(c, mg, () => rect(c, PL.x, PL.y, PL.w, PL.h, 0, PAL.plate));
  Mdl.USED.forEach((n, i) => {
    const r0 = K.lerpRect(deckRect(i), MID_SLOTS[i], fan), r = K.lerpRect(r0, PL, mg), k = smooth((t - tTints[i]) / 0.25);
    if (mg < 0.02) K.filterPlate(stage, n, r, {alpha: aIn, tint: k, label: fan > 0.5});
    else K.plateImage(stage, Mdl.TINT[n], r, {alpha: lerp(1, Mdl.ASSIGN[n] === 'G' ? 1 : 0.5, mg), op: 'lighter'});
  });
  const fin = smooth((t - tMerge[1]) / 0.35);
  if (fin > 0.01) K.plateImage(stage, Mdl.COMPOSITE, PL, {alpha: fin, gain: 0.45});
  if (mg > 0.01) K.frameRect(stage, PL, mg);
  // 배정 쪽지(판 아래 이름 옆) — 규칙
  Mdl.USED.forEach((n, i) => {
    const k = smooth((t - tTints[i]) / 0.25) * (1 - mg) * smooth((fan - 0.5) * 2); if (k <= 0.01) return;
    const r = MID_SLOTS[i], ch = Mdl.ASSIGN[n];
    withAlpha(c, k, () => K.uText(stage, `→ ${K.CH_NAME[ch]}`, r.x + r.w / 2, r.y + r.h + 54, {size: 24, weight: 700, color: mix(PAL.ink, K.CH[ch], 0.6), align: 'center'}));
  });
}
function essence(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.ess0, '핵심', '색은 사람이 규칙을 정해 입힌다']]);
  deck(stage, t, pl.essFan, pl.essTint, pl.essMerge, K.fadeIn(t, pl.ess0, 0.4));
  topNote(stage, '필터 다섯 장 = 흑백 판 다섯', K.win(t, pl.essFan[0], pl.essTint[0]));
  topNote(stage, '파랑 = F062 + F106 · 초록 = F158 · 빨강 = F184 + F213', K.fadeIn(t, pl.essTint[0]));
}

// ---------------------------------------------------------------------------------------------------
// 계기 공통: 자 + 추적 별의 스펙트럼 + 필터 띠 + 막대
// ---------------------------------------------------------------------------------------------------
function trackBars(stage, a2, a, o = {}) {
  const v = Mdl.starBars(TR.T, a2, TR_LUM), g = o.ghost ? Mdl.starBars(TR.T, 0, TR_LUM) : null;
  Mdl.USED.forEach((n, i) => {
    const q = o.rise ? o.rise[i] : 1; if (q <= 0.01) return;
    K.valueBar(stage, n, v[i] * q, {alpha: a * (o.aBar?.[i] ?? 1), ghost: g ? g[i] : null, color: o.colors?.[i]});
  });
}

// ---------------------------------------------------------------------------------------------------
// filters — 필터를 바꿀 때마다 흑백 판 한 장. 같은 별의 값이 파장마다 다르다
// ---------------------------------------------------------------------------------------------------
function filters(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, aIn = K.fadeIn(t, pl.fil0, 0.4);
  K.headList(stage, t, [[pl.fil0, '필터', '필터 하나 = 흑백 사진 한 장']]);
  // 판: 합성 → 지금 필터의 흑백 판
  let cur = -1; pl.fSw.forEach((s, i) => { if (t >= s) cur = i; });
  K.plateImage(stage, Mdl.COMPOSITE, PL, {alpha: aIn * (1 - smooth((t - pl.fSw[0]) / 0.3)), gain: 0.45});
  pl.fSw.forEach((s, i) => {
    const a = smooth((t - s) / 0.3) * (i < 4 ? 1 - smooth((t - pl.fSw[i + 1]) / 0.3) : 1);
    if (a > 0.01) K.plateImage(stage, Mdl.GRAY[Mdl.USED[i]], PL, {alpha: a});
  });
  K.frameRect(stage, PL, aIn);
  const [sx, sy] = K.onPlate(PL, TR.u, TR.v);
  K.tracer(c, sx, sy, 20, aIn);
  if (cur >= 0) K.tagBox(stage, `필터 ${Mdl.USED[cur]}`, PL.x + 110, PL.y + 36, {alpha: aIn, color: PAL.warm});
  // 계기
  K.ruler(stage, {alpha: aIn});
  const pts = Mdl.spectrum(TR.T, TR.a2);
  K.spectrumCurve(stage, pts, SPEC_PEAK_TR * 1.05, {alpha: aIn * 0.9});
  if (cur >= 0) {
    const n = Mdl.USED[cur], a = smooth((t - pl.fSw[cur]) / 0.3);
    K.bandRect(stage, n, {alpha: a, color: PAL.warm, label: true, labelColor: PAL.warmHi});
    K.bandArea(stage, pts, SPEC_PEAK_TR * 1.05, n, {alpha: smooth((t - Math.max(pl.fSw[cur], cur === 0 ? pl.pass : 0)) / 0.4)});
    // 빛줄기: 별 → 필터 띠(지나간 빛만)
    const f = Mdl.FBY[n], bx = K.gx(f.c);
    K.beam(stage, [sx, sy + 24], [bx, K.G.top - 6], '#FFE3B8', 4, 0.5 * K.win(t, pl.fSw[cur] + 0.05, pl.fSw[cur] + 0.9, 0.2));
  }
  trackBars(stage, TR.a2, aIn, {rise: pl.fBar.map(b => smooth((t - b) / 0.4))});
  topNote(stage, '별빛의 모양은 흑체 모형 · 필터 띠는 NASA WFI 표', K.fadeIn(t, pl.fSw[0]));
}

// ---------------------------------------------------------------------------------------------------
// infrared — 같은 자를 위로 키운 '파장 지도': 눈의 띠는 왼쪽 끝 조금, 로먼의 띠 여덟 가운데 일곱은 적외선
// ---------------------------------------------------------------------------------------------------
const MAP = {y0: 560, y1: 1010};
function infrared(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, aIn = K.fadeIn(t, pl.ir0, 0.4);
  K.headList(stage, t, [[pl.ir0, '눈과 로먼', '로먼의 필터는 대부분 적외선']]);
  const xv0 = K.gx(0.4), xv1 = K.gx(0.7), xr = K.gx(2.4);
  // 보이는 빛 기둥(계산한 무지개)
  const aEye = K.fadeIn(t, pl.eye);
  if (aEye > 0.01) withAlpha(c, aEye, () => {
    for (let i = 0; i < 60; i++) { const l = 0.4 + 0.3 * i / 60, x = K.gx(l); c.fillStyle = Mdl.css(Mdl.spectralLin(l), 0.55); c.fillRect(x, MAP.y0, K.gx(l + 0.005) - x + 1, MAP.y1 - MAP.y0); }
    K.uText(stage, '눈에 보이는 빛', (xv0 + xv1) / 2 + 40, MAP.y0 - 22, {size: 26, weight: 700, color: PAL.ink, align: 'center', ...K.so});
  });
  const aIR = K.fadeIn(t, pl.longer);
  if (aIR > 0.01) withAlpha(c, aIR, () => {
    rect(c, xv1, MAP.y0, xr - xv1, MAP.y1 - MAP.y0, 0, rgba('#2A2A30', 0.55));
    for (let x = xv1 + 10; x < xr; x += 26) line(c, [[x, MAP.y1], [Math.min(xr, x + 60), MAP.y1 - 60]], rgba(PAL.border, 0.6), 1.5);
    K.uText(stage, '적외선 — 눈에 안 보임', (xv1 + xr) / 2 + 40, MAP.y0 - 22, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
  });
  // 로먼의 범위(괄호)
  const br = prog(t, pl.roman2, pl.upTo + 0.5);
  if (br > 0.01) {
    const x0 = K.gx(0.48), x1 = lerp(x0, K.gx(2.3), br), y = MAP.y0 + 34;
    line(c, [[x0, y + 12], [x0, y], [x1, y], ...(br > 0.98 ? [[x1, y + 12]] : [])], PAL.warm, 4);
    K.uText(stage, '로먼 0.48 ~ 2.3 μm', (x0 + K.gx(2.3)) / 2, y - 20 + 2, {size: 26, weight: 700, color: PAL.warmHi, align: 'center', alpha: K.fadeIn(t, pl.upTo), ...K.so});
  }
  // 필터 여덟(줄마다 하나) — F062 만 보이는 빛에 걸친다
  Mdl.FILTERS.forEach((f, i) => {
    const a = K.fadeIn(t, pl.bands8[i], 0.25); if (a <= 0.01) return;
    const y0 = MAP.y0 + 74 + i * 40, vis = Mdl.VISIBLE_FILTERS.includes(f.name), hl = K.fadeIn(t, pl.seven);
    const col = hl > 0.01 ? mix(PAL.bar, vis ? PAL.warm : PAL.cool, hl) : PAL.bar;
    K.bandRect(stage, f.name, {alpha: a, y0, h: 26, color: col, fill: 0.6});
    K.uText(stage, f.name, K.gx(f.lo) - 12, y0 + 14, {size: 24, weight: 700, color: PAL.ink, align: 'right', alpha: a});
  });
  const a7 = K.fadeIn(t, pl.seven);
  if (a7 > 0.01) K.bigNumber(stage, '8 중 7', K.gx(2.0), MAP.y0 + 150, {alpha: a7, size: 70, color: PAL.coolHi, sub: '적외선 필터'});
  K.ruler(stage, {alpha: aIn, eyeLabel: false});
  Mdl.USED.forEach(n => K.bandRect(stage, n, {alpha: aIn * 0.8}));
  topNote(stage, '가시광 필터 1(F062) · 적외선 필터 7 · NASA WFI 표', a7);
}

// ---------------------------------------------------------------------------------------------------
// assign — 색이 없는 판에 규칙으로 색: 짧은 둘 파랑, 가운데 초록, 긴 둘 빨강 → 겹쳐 대표색
// ---------------------------------------------------------------------------------------------------
function assign(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, aIn = K.fadeIn(t, pl.as0, 0.4), mg = prog(t, pl.asMerge[0], pl.asMerge[1]);
  K.headList(stage, t, [[pl.as0, '색 입히기', '짧은 파장은 파랑, 긴 파장은 빨강'], [pl.asMerge[0], '대표색', '보이지 않는 빛을 대신 나타내는 색']]);
  const tints = Mdl.USED.map(n => pl.asTint[n]);
  if (mg > 0.01) withAlpha(c, mg, () => rect(c, PL.x, PL.y, PL.w, PL.h, 0, PAL.plate));
  Mdl.USED.forEach((n, i) => {
    const r = K.lerpRect(MID_SLOTS[i], PL, mg), k = smooth((t - tints[i]) / 0.3);
    if (mg < 0.02) K.filterPlate(stage, n, r, {alpha: aIn, tint: k});
    else K.plateImage(stage, Mdl.TINT[n], r, {alpha: lerp(1, Mdl.ASSIGN[n] === 'G' ? 1 : 0.5, mg), op: 'lighter'});
  });
  const fin = smooth((t - pl.asMerge[1]) / 0.35);
  if (fin > 0.01) K.plateImage(stage, Mdl.COMPOSITE, PL, {alpha: fin, gain: 0.45});
  if (mg > 0.01) K.frameRect(stage, PL, mg);
  // F062 는 눈에 보이는 빛(판 옆 쪽지)
  const r0 = MID_SLOTS[0];
  K.note(stage, 'F062는 눈에 보이는 빛', r0.x + r0.w / 2, r0.y - 22, {alpha: K.win(t, pl.tintB, pl.asMerge[0]) , color: PAL.warmHi});
  // 계기: 띠가 배정 색을 받는다
  K.ruler(stage, {alpha: aIn});
  Mdl.USED.forEach((n, i) => {
    const k = smooth((t - tints[i]) / 0.3);
    K.bandRect(stage, n, {alpha: aIn, color: k > 0.01 ? mix(PAL.bar, K.CH[Mdl.ASSIGN[n]], k) : PAL.bar, fill: 0.7, label: true, labelColor: k > 0.5 ? mix(PAL.ink, K.CH[Mdl.ASSIGN[n]], 0.6) : PAL.ink});
  });
  // 규칙: 짧은 → 파랑 … 긴 → 빨강 (자 위 화살표)
  const aRule = K.fadeIn(t, pl.rule);
  if (aRule > 0.01) withAlpha(c, aRule * (1 - K.fadeIn(t, pl.tintB - 0.2)), () => {
    const y = K.G.top + 30, x0 = K.gx(0.6), x1 = K.gx(2.2);
    const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, PAL.chB); g.addColorStop(0.5, PAL.chG); g.addColorStop(1, PAL.chR);
    c.strokeStyle = g; c.lineWidth = 8; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    K.arrow(c, [x1 - 10, y], [x1 + 18, y], PAL.chR, 8);
    K.uText(stage, '짧은 파장 → 파랑', x0 + 90, y + 30, {size: 24, weight: 700, color: PAL.ink, align: 'center'});
    K.uText(stage, '긴 파장 → 빨강', x1 - 80, y + 30, {size: 24, weight: 700, color: PAL.ink, align: 'center'});
  });
  topNote(stage, '파랑 = F062 + F106 · 초록 = F158 · 빨강 = F184 + F213 · NASA 이미지 설명', K.win(t, pl.tintB, pl.rep - 0.2));
  if (t > pl.rep - 0.2) K.tagBox(stage, '대표색 (representative color) · 짧은 파장 → 파랑은 관례', 540, NOTE_Y, {alpha: K.fadeIn(t, pl.rep), size: 26, color: PAL.warm});
}

// ---------------------------------------------------------------------------------------------------
// dust — 먼지가 늘수록 짧은 파장 값부터 줄어 붉어지고, 가장 두꺼운 곳은 빨강 판에서도 어둡다
// ---------------------------------------------------------------------------------------------------
function dustA2(pl, t) {
  if (t < pl.a2Track[0]) return 0;
  if (t < pl.a2More[0]) return TR.a2 * prog(t, pl.a2Track[0], pl.a2Track[1]);
  return lerp(TR.a2, A2_THICK, prog(t, pl.a2More[0], pl.a2More[1]));
}
function swatch(stage, rgb, x, y, a, label) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  K.unlitRect(stage, x - 80, y - 70, 160, 170, 1);
  withAlpha(c, a, () => {
    rect(c, x - 78, y - 66, 156, 162, 10, rgba('#0D0D0F', 0.86), rgba(PAL.border, 0.95), 2);
    circle(c, x, y, 44, `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`);
    stage.text(label, x, y + 72, {size: 24, weight: 700, color: PAL.ink, align: 'center'});
  });
}
function dust(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, aIn = K.fadeIn(t, pl.du0, 0.4), a2 = dustA2(pl, t);
  K.headList(stage, t, [[pl.du0, '먼지', '짧은 파장일수록 더 가린다']]);
  K.plateImage(stage, Mdl.COMPOSITE, PL, {alpha: aIn, gain: 0.45});
  K.frameRect(stage, PL, aIn);
  // 판 위 표시: 추적 별 → (먼지를 많이 지남) → (가장 두꺼움)
  const [tx, ty] = K.onPlate(PL, TR.u, TR.v), [mx, my] = K.onPlate(PL, SPOTS.mid.u, SPOTS.mid.v), [hx, hy] = K.onPlate(PL, SPOTS.thick.u, SPOTS.thick.v);
  K.tracer(c, tx, ty, 20, aIn * (1 - K.fadeIn(t, pl.a2More[0])));
  const aMid = K.win(t, pl.a2More[0] + 0.3, pl.thick - 0.4), aThick = K.fadeIn(t, pl.thick - 0.4);
  K.tracer(c, mx, my, 26, aMid); K.tracer(c, hx, hy, 26, aThick);
  if (aMid > 0.01) K.tagBox(stage, '먼지를 많이 지남 — 붉음', clamp(mx, 300, 780), my - 60, {alpha: aMid});
  if (aThick > 0.01) K.tagBox(stage, '가장 두꺼운 먼지 — 어두움', clamp(hx, 300, 780), hy + (hy > 800 ? -60 : 60), {alpha: aThick});
  // 이 별의 색(같은 별, 먼지만 바꿈) — 다섯 값을 배정대로 모은 계산값
  swatch(stage, Mdl.starColor(TR.T, a2, TR_LUM), PL.x + PL.w - 96, PL.y + 92, aIn * K.fadeIn(t, pl.a2Track[0]), '이 별의 색');
  // 계기
  K.ruler(stage, {alpha: aIn});
  const peak = SPEC_PEAK;
  K.spectrumCurve(stage, Mdl.spectrum(TR.T, 0), peak, {alpha: aIn * 0.7, color: PAL.cool, dash: [6, 5], width: 2});
  K.spectrumCurve(stage, Mdl.spectrum(TR.T, a2), peak, {alpha: aIn});
  // 먼지 투과(0 ~ 1): 짧은 파장일수록 낮다
  const aT = K.fadeIn(t, pl.short - 0.3);
  if (aT > 0.01) {
    const P2 = []; for (let i = 0; i <= 120; i++) { const l = 0.4 + 2.0 * i / 120; P2.push([K.gx(l), K.G.base - (K.G.base - K.G.top) * Mdl.trans(l, a2)]); }
    withAlpha(c, aT, () => line(c, P2, PAL.warm, 3));
    K.uText(stage, '먼지를 지나는 몫', K.gx(2.15), K.G.top + 2, {size: 24, weight: 700, color: PAL.warmHi, align: 'center', alpha: aT});
  }
  const hlB = K.win(t, pl.blue, pl.a2More[0]), hlR = K.win(t, pl.red, pl.a2More[0]);
  trackBars(stage, a2, aIn * K.fadeIn(t, pl.a2Track[0]), {ghost: true, colors: Mdl.USED.map(n => Mdl.ASSIGN[n] === 'B' ? mix(PAL.bar, PAL.chB, hlB) : Mdl.ASSIGN[n] === 'R' ? mix(PAL.bar, PAL.chR, hlR) : PAL.bar)});
  topNote(stage, '먼지 모양과 소광 법칙은 모형', K.fadeIn(t, pl.dustOn));
}

// ---------------------------------------------------------------------------------------------------
// eye — 같은 자 위의 '닿는 몫'(로그): 보이는 빛 1조분의 1, 가장 긴 적외선 10분의 1. 그리고 맨눈 그림
// ---------------------------------------------------------------------------------------------------
const LC = {y0: 590, y1: 1000};
const ly = T => LC.y0 + (-Math.log10(Math.max(T, 1e-13))) / 12 * (LC.y1 - LC.y0);
function eye(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, aIn = K.fadeIn(t, pl.ey0, 0.4), aChart = aIn * (1 - smooth((t - pl.wipe[0] + 0.3) / 0.4));
  K.headList(stage, t, [[pl.ey0, '맨눈이라면', '보이는 빛은 거의 닿지 않는다'], [pl.wipe[0], '맨눈이라면', '사진처럼 보이지 않는다']]);
  if (aChart > 0.01) {
    withAlpha(c, aChart, () => {
      rect(c, K.G.x0 - 20, LC.y0 - 30, K.G.x1 - K.G.x0 + 40, LC.y1 - LC.y0 + 60, 10, rgba('#0D0D0F', 0.55), rgba(PAL.border, 0.8), 1.5);
      [[1, '1'], [1e-3, '1/1000'], [1e-6, '1/100만'], [1e-9, '1/10억'], [1e-12, '1/1조']].forEach(([v, s]) => {
        const y = ly(v); line(c, [[K.G.x0, y], [K.G.x1, y]], rgba(PAL.border, 0.9), 1.5, {dash: [4, 6]});
        stage.text(s, K.G.x1 - 4, y - 16, {size: 24, weight: 500, color: PAL.muted, align: 'right'});
      });
      stage.text('은하 한가운데까지 먼지를 지나 닿는 몫', K.G.x0 + 4, LC.y0 - 4, {size: 24, weight: 700, color: PAL.ink, align: 'left'});
    });
    // 곡선: 긴 파장에서 짧은 파장 쪽으로 그려 나감
    const lmin = lerp(2.4, 0.4, prog(t, pl.curve[0], pl.curve[1])), pts = [];
    for (let l = 2.4; l >= lmin - 1e-9; l -= 0.01) pts.push([K.gx(l), ly(Mdl.trans(l, Mdl.A_CENTER))]);
    if (pts.length > 1) withAlpha(c, aChart, () => line(c, pts, PAL.warm, 4));
    // 표시: 0.55 μm 에서 1조 가운데 하나
    const aT = K.fadeIn(t, pl.trillion) * aChart;
    if (aT > 0.01) {
      const x = K.gx(Mdl.V_WL), y = ly(Mdl.trans(Mdl.V_WL, Mdl.A_CENTER));
      withAlpha(c, aT, () => { circle(c, x, y, 9, PAL.warmHi); });
      K.tagBox(stage, '보이는 빛 · 1조 가운데 하나', x + 200, y - 60, {alpha: aT, color: PAL.warm});
    }
    // 다섯 필터 띠의 평균 몫(점) — 가장 긴 띠(F213)만 10분의 1쯤
    const aB = K.fadeIn(t, pl.longest) * aChart;
    if (aB > 0.01) Mdl.USED.forEach(n => {
      const f = Mdl.FBY[n], tr = Mdl.bandTransmission(n, Mdl.A_CENTER), y = ly(tr), hi = n === 'F213';
      withAlpha(c, aB, () => { line(c, [[K.gx(f.lo), y], [K.gx(f.hi), y]], 'rgba(8,8,10,0.8)', 10); line(c, [[K.gx(f.lo), y], [K.gx(f.hi), y]], hi ? PAL.coolHi : PAL.bar, 6, {cap: 'butt'}); stage.text(n, K.gx(f.c), y + 26, {size: 24, weight: 700, color: hi ? PAL.coolHi : PAL.muted, align: 'center'}); });
    });
    const aTen = K.fadeIn(t, pl.tenth) * aChart;
    if (aTen > 0.01) { const x = K.gx(2.0), y = ly(0.1); withAlpha(c, aTen, () => circle(c, x, y, 9, PAL.coolHi)); K.tagBox(stage, '2 μm · 열 가운데 하나', x - 60, y + 120, {alpha: aTen, color: PAL.cool}); }
  }
  // 맨눈 그림: 같은 별·같은 먼지를 보이는 빛으로(원뿔세포 모형) — 왼쪽부터 닦아 낸다
  const aw = smooth((t - pl.wipe[0] + 0.2) / 0.4);
  if (aw > 0.01) {
    const q = prog(t, pl.wipe[0] + 0.3, pl.wipe[1]), xw = PL.x + PL.w * q;
    K.plateImage(stage, Mdl.COMPOSITE, PL, {alpha: aw, gain: 0.45});
    if (q > 0) {
      c.save(); c.beginPath(); c.rect(PL.x, PL.y, xw - PL.x, PL.h); c.clip();
      c.drawImage(Mdl.EYEVIEW, PL.x, PL.y, PL.w, PL.h); c.restore();
      withAlpha(c, aw * (1 - smooth((q - 0.97) / 0.03)), () => { line(c, [[xw, PL.y - 8], [xw, PL.y + PL.h + 8]], 'rgba(8,8,10,0.8)', 6); line(c, [[xw, PL.y - 8], [xw, PL.y + PL.h + 8]], PAL.warm, 3); });
    }
    K.frameRect(stage, PL, aw);
    K.tagBox(stage, '맨눈(모형)', PL.x + 100, PL.y + 36, {alpha: aw * smooth(q * 4)});
    K.tagBox(stage, '로먼 필터(모형)', PL.x + PL.w - 120, PL.y + 36, {alpha: aw * (1 - smooth((q - 0.8) / 0.15))});
  }
  K.ruler(stage, {alpha: aIn});
  Mdl.USED.forEach(n => K.bandRect(stage, n, {alpha: aIn * 0.8}));
  topNote(stage, ['가시광 약 30등급, 2 μm 약 2.5등급의 문헌 값에서 계산', '연구에 따라 더 큼'], aIn * (1 - smooth((t - pl.wipe[0]) / 0.3)));
  topNote(stage, '어두운 밤하늘 기준 · 눈 그림은 원뿔세포 모형', K.fadeIn(t, pl.wipe[0] + 0.3));
}

// ---------------------------------------------------------------------------------------------------
// phone — 다섯 값 → 색 하나(측정값을 옮김). 휴대전화는 눈에 맞춘 세 필터
// ---------------------------------------------------------------------------------------------------
const BAYER = (i, j) => (j % 2 === 0 ? (i % 2 === 0 ? 'R' : 'G') : (i % 2 === 0 ? 'G' : 'B'));
const PH_PHOTONS = (() => { const r = Mdl.rng(777), out = []; for (let i = 0; i < 220; i++) out.push({k: Math.floor(r() * 40), t: r(), dx: (r() - 0.5) * 0.5}); return out.sort((a, b) => a.t - b.t); })();
const PH_COL = {R: [1, 0.2, 0.15], G: [0.25, 1, 0.3], B: [0.25, 0.4, 1]};
function phone(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, aIn = K.fadeIn(t, pl.ph0, 0.4), zq = prog(t, pl.zoomV[0], pl.zoomV[1]);
  K.headList(stage, t, [[pl.ph0, '측정값', '색은 밝기의 차이를 옮긴 것'], [pl.phone, '휴대전화 카메라', '눈에 맞춘 세 필터']]);
  const view = {l0: lerp(0.4, 0.38, zq), l1: lerp(2.4, 0.75, zq)};
  // s19: 합성 판 + 추적 별 + 다섯 값 → 색
  const aPlate = aIn * (1 - smooth((t - pl.phone) / 0.5));
  if (aPlate > 0.01) {
    K.plateImage(stage, Mdl.COMPOSITE, PL, {alpha: aPlate, gain: 0.45});
    K.frameRect(stage, PL, aPlate);
    const [sx, sy] = K.onPlate(PL, TR.u, TR.v);
    K.tracer(c, sx, sy, 20, aPlate);
    const sw = [PL.x + PL.w - 96, PL.y + 92], aS = K.fadeIn(t, pl.toColor) * aPlate;
    swatch(stage, Mdl.starColor(TR.T, TR.a2, TR_LUM), sw[0], sw[1], aS, '이 별의 색');
    // 막대 → 배정된 채널 → 견본(선의 색 = 배정)
    const am = K.fadeIn(t, pl.measure) * aPlate * (1 - smooth((t - pl.toColor - 1.2) / 0.5));
    if (am > 0.01) Mdl.USED.forEach(n => {
      const x = K.gx(Mdl.FBY[n].c), col = K.CH[Mdl.ASSIGN[n]], q = prog(t, pl.measure, pl.toColor);
      const a = [x, K.G.base - 110], b = [lerp(x, sw[0], q), lerp(K.G.base - 110, sw[1] + 40, q)];
      withAlpha(c, am, () => { line(c, [a, b], 'rgba(8,8,10,0.7)', 6); line(c, [a, b], col, 3); });
    });
  }
  // s20~: 휴대전화 센서(베이어 배열)
  const aB = K.fadeIn(t, pl.phone, 0.5);
  if (aB > 0.01) {
    const show = {R: K.fadeIn(t, pl.phR), G: K.fadeIn(t, pl.phG), B: K.fadeIn(t, pl.phB)};
    for (let k = 0; k < 40; k++) {
      const cr = cellR(k), ch = BAYER(k % 8, Math.floor(k / 8)), col = PH_COL[ch], a = show[ch];
      withAlpha(c, aB, () => rect(c, cr.x, cr.y, cr.w, cr.h, 0, '#18181B', PAL.border, 1.5));
      if (a > 0.01) withAlpha(c, aB * a, () => rect(c, cr.x + 6, cr.y + 6, cr.w - 12, cr.h - 12, 4, Mdl.css(col.map(v => v * 0.55), 0.9)));
    }
    K.frameRect(stage, GR, aB);
    // 빛 알갱이(흰빛)가 필터 칸으로 떨어진다 — 1.6초마다 되풀이(같은 사슬)
    const loop = 1.6, ph = ((t - pl.phone) % loop + loop) % loop / loop;
    for (const e of PH_PHOTONS) {
      const d = ph - e.t * 0.8; if (d < 0 || d > 0.2) continue;
      const cr = cellR(e.k), q = d / 0.2, x = cr.x + cr.w * (0.5 + e.dx), y = lerp(GR.y - 70, cr.y + cr.h / 2, q);
      K.photon(stage, x, y, aB * smooth(q * 4) * (1 - smooth((q - 0.85) / 0.15)), 5);
    }
  }
  // 계기: 자(보이는 빛 쪽으로 늘림), 로먼 띠는 밖으로, 휴대전화 세 띠, 눈의 세 세포
  K.ruler(stage, {alpha: aIn, view, eyeLabelAlpha: 1 - zq});
  Mdl.USED.forEach(n => K.bandRect(stage, n, {alpha: aIn * (1 - zq * 0.6), view, color: PAL.bar}));
  if (t < pl.phone) trackBars(stage, TR.a2, aIn, {colors: Mdl.USED.map(n => mix(PAL.bar, K.CH[Mdl.ASSIGN[n]], K.fadeIn(t, pl.measure)))});
  if (zq > 0.01) {
    for (const [ch, tt] of [['R', pl.phR], ['G', pl.phG], ['B', pl.phB]]) {
      const a = K.fadeIn(t, tt) * zq; if (a <= 0.01) continue;
      const pts = []; for (let i = 0; i <= 160; i++) { const l = view.l0 + (view.l1 - view.l0) * i / 160; pts.push([l, Mdl.PHONE[ch](l)]); }
      K.spectrumCurve(stage, pts, 1, {alpha: a, view, color: Mdl.css(PH_COL[ch]), fill: Mdl.css(PH_COL[ch], 0.22), width: 3});
    }
    const aC = K.fadeIn(t, pl.cones) * zq;
    if (aC > 0.01) for (const k of ['L', 'M', 'S']) {
      const pts = []; for (let i = 0; i <= 160; i++) { const l = 0.38 + 0.34 * i / 160; pts.push([l, Mdl.cone(k, l)]); }
      K.spectrumCurve(stage, pts, 1, {alpha: aC, view, color: PAL.ink, dash: [7, 5], width: 2.5});
    }
    K.uText(stage, '점선 = 눈의 세 세포', K.G.x1 - 120, K.G.top + 4, {size: 24, weight: 700, color: PAL.ink, align: 'center', alpha: K.fadeIn(t, pl.cones) * zq});
  }
  topNote(stage, '휴대전화 필터·눈 세포 곡선은 모형(봉우리 자리만 실측)', K.fadeIn(t, pl.phone));
}

// ---------------------------------------------------------------------------------------------------
// close — 판 다섯 → 규칙으로 색 → 겹침, 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx);
  deck(stage, t, pl.clFan, pl.clTint, pl.clMerge, K.fadeIn(t, pl.cl0, 0.4));
  K.closing(stage, K.fadeIn(t, pl.cl0 + 0.3, 0.5), K.fadeIn(t, pl.cl0 + 0.8, 0.5));
}

export const scenes = {hook, release, detector, essence, filters, infrared, assign, dust, eye, phone, close};
