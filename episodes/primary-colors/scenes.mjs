// 63 빛의 삼원색과 색의 삼원색 — 장면.
// 무대 위의 모든 색(벤 그림의 칸, 섞인 빛, 잉크, 리본의 판과 되살린 색, 부화소)과 계기(스펙트럼·세 세포 막대·보이는 색)는
// model.mjs 의 계산값이다(빛 = 스펙트럼의 합, 물감 = 반사율의 곱, 화면 색 = 세 세포 반응 → M⁻¹ → sRGB). 자리는 kit.trio 로 계산한다.
// 빛나는 것(lit): 등에서 나온 빛 원반·빛줄기, 환등기의 빛, 화면의 부화소, 눈으로 들어가는 빛 한 줄기. 잉크·종이·리본·필터는 무광.
// 시각은 plan.mjs(같은 시계 — make_sound.mjs 도 같은 표를 쓴다).
import * as K from './kit.mjs';
import * as Mdl from './model.mjs';
import {plan} from './plan.mjs';
const {PAL, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, rgba, mix} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.40, r0: 0.05, r1: 0.62}};   // 밝은 곳 = 섞는 무대(머리글 아래 ~ 계기 위)
export const captionLayout = {};

const LIN = {R: [1, 0, 0], G: [0, 1, 0], B: [0, 0, 1]};
const LIGHT8 = Mdl.table(m => Mdl.lightCombo(m));
const INK8 = Mdl.table(m => Mdl.inkCombo(m));
const REAL8 = Mdl.table(m => Mdl.inkCombo(m, Mdl.INK_REAL));
const WHITE_SPEC = Mdl.lightSpec(1, 1, 1), KL = 1 / Math.max(...WHITE_SPEC);   // 계기 세로 배율: 흰 빛의 봉우리 = 판 높이
const LAMP_SPEC = Mdl.mul(Mdl.LAMP, Mdl.PAPER_SPEC), KB = 1 / Math.max(...Mdl.LAMP) * 0.92;
const clamp01 = clamp;
const pulse = (t, t0, d = 0.6) => (t < t0 || t > t0 + d ? 0 : Math.sin((t - t0) / d * Math.PI));
const step = (t, t0, d = 0.5) => smooth((t - t0) / d);

/** 빛 조합(세기 r, g, b) → 계기 값. */
const readRGB = (r, g, b) => K.readLight(Mdl.lightSpec(r, g, b));
/** 잉크 칸(반사율) → 계기 값(흰 등 아래, 흰 등 반응 대비). */
function readInk(set, names) {
  const R = Mdl.stack(set, names), s = Mdl.mul(Mdl.LAMP, R);
  return {spec: s, bars: Mdl.rel(Mdl.lms(s), Mdl.WHITE_LAMP), seen: Mdl.reflLin(R)};
}
const mixRead = (A, B, q) => ({spec: A.spec.map((v, i) => lerp(v, B.spec[i], q)), bars: A.bars.map((v, i) => lerp(v, B.bars[i], q)), seen: A.seen.map((v, i) => lerp(v, B.seen[i], q))});

// =====================================================================================================
// hook — 결과 먼저(0~1.6초 모여 겹침: 가운데 흰색 / 검정) → '검은색이' 무렵 처음 자리로 → s02 에서 천천히 다시 겹침
// =====================================================================================================
// 0초 그림: 왼쪽 어두운 벽에 빛 원반 셋(세로 한 줄), 오른쪽 흰 종이에 잉크 원반 셋(세로 한 줄). 1.6초에 각각 겹친다.
// 첫 순간 점검은 회색조로 잰다 — 빨강·파랑 빛은 숯색 바탕과 회색조 차이가 작아 빛 원반을 크게(r 230, 세로 간격 1.65 r) 두었다(brief.md '첫 순간').
const HK = {L: {cx: 275, cy: 780}, I: {cx: 805, cy: 780}, rL: 230, rI: 200, off: 0.30, gapL: 1.65, gap: 1.4, paper: [536, 286, 540, 980]};
function hookRow(t, p) {
  // 0 = 겹침(삼각), 1 = 세로 한 줄(처음 자리)
  const meet = easeInOut(t / p.hookMeet), sep = smooth((t - p.hookSep0) / (p.hookSep1 - p.hookSep0));
  const back = 1 - meet + sep * meet;
  return [clamp(back - smooth((t - p.s02Light) / 1.8)), clamp(back - smooth((t - p.s02Ink - 0.2) / 1.8))];
}
/** 세 원반의 자리 — 삼각(겹침)과 세로 한 줄 사이. */
function column(cx, cy, r, off, q, gap) {
  const tri = K.trio(cx, cy, r, off, 0), col = [[cx, cy - gap * r], [cx, cy], [cx, cy + gap * r]];
  return tri.map((v, i) => [lerp(v[0], col[i][0], q), lerp(v[1], col[i][1], q)]);
}
function hook(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, [rowL, rowI] = hookRow(t, p);
  const posL = column(HK.L.cx, HK.L.cy, HK.rL, HK.off, rowL, HK.gapL ?? HK.gap), posI = column(HK.I.cx, HK.I.cy, HK.rI, HK.off, rowI, HK.gap);
  K.lightVenn(stage, posL.map((q, i) => ({x: q[0], y: q[1], r: HK.rL, a: 1, col: LIN['RGB'[i]]})));
  K.paper(stage, ...HK.paper);
  K.inkVenn(stage, posI.map(q => ({x: q[0], y: q[1], r: HK.rI, a: 1})), INK8);
  K.captionBand(c);
  const q = smooth((t - p.morph[0]) / (p.morph[1] - p.morph[0]));
  if (q > 0) withAlpha(c, q, () => K.topBand(c));
  K.posterTitle(stage, q);
  if (q >= 1) K.head(stage, '빛의 삼원색과 색의 삼원색', K.POSTER.head);
  K.tagBox(stage, '빛 · 빨강 초록 파랑', HK.L.cx, 1150, {alpha: K.win(t, p.s02Light - 0.4, 99), size: 26});
  K.tagBox(stage, '물감 · 청록 자홍 노랑', HK.I.cx, 1150, {alpha: K.win(t, p.s02Ink - 0.4, 99), size: 26});
}

// =====================================================================================================
// origin — s03 원색의 뜻(초록+파랑은 빨강이 되지 못함 → 셋을 섞어 여러 색), s04 영 1802, s05 맥스웰 1861
// =====================================================================================================
const CHIPS = [[1, 0.45, 0], [1, 0, 0.5], [0.55, 0, 1], [0, 0.55, 1], [0.5, 1, 0], [0, 1, 0.5], [1, 1, 1], [0.45, 0.45, 0.45]];
function origin(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx;
  const a3 = K.fadeOut(t, p.o4 - 0.3, 0.4) * K.fadeIn(t, ctx.scene.start, 0.4);
  const a4 = K.win(t, p.o4 - 0.1, p.o5 - 0.3, 0.4), a5 = K.fadeIn(t, p.o5 - 0.1, 0.4);
  // ---- s03
  if (a3 > 0.01) withAlpha(c, a3, () => {
    K.wall(stage, 80, 440, 920, 580);
    const r = 105, y = 640, mixQ = easeInOut((t - p.o3Mix) / 0.9), many = easeInOut((t - p.o3Many) / 1.0);
    // 초록·파랑의 세기를 바꿔 가며 겹쳐도 빨강 성분은 0(계산: 선형 R = 0)
    const wv = 0.5 + 0.5 * Math.sin((t - p.o3Mix) * 2.2), g = mixQ > 0 ? lerp(1, 0.35 + 0.65 * wv, mixQ) : 1, b = mixQ > 0 ? lerp(1, 1 - 0.65 * wv, mixQ) : 1;
    const xr = 260, xg = lerp(540, 700, mixQ), xb = lerp(820, 700, mixQ);
    const fade = 1 - many;
    K.lightVenn(stage, [{x: xr, y, r, a: 1, col: LIN.R}, {x: xg, y, r, a: g, col: LIN.G}, {x: xb, y, r, a: b, col: LIN.B}], {alpha: fade});
    K.tag(stage, '빨강', xr, y + r - 8, xr, y + r + 48, {alpha: fade * K.fadeIn(t, p.o3Mix, 0.4)});
    K.tag(stage, '초록 + 파랑', 700, y + r - 8, 700, y + r + 48, {alpha: fade * K.fadeIn(t, p.o3Mix + 0.6, 0.4)});
    // 셋을 섞어 여러 색: 세 빛의 세기 조합(칩 여덟) — 칩의 색 = 원색 빛 세기의 합(계산)
    if (many > 0.01) {
      const pos = K.trio(540, 650, 130, 0.55, 0);
      const ww = CHIPS[Math.floor(clamp((t - p.o3Many - 0.6) / 0.45, 0, CHIPS.length - 1))];
      K.lightVenn(stage, pos.map((q, i) => ({x: q[0], y: q[1], r: 130, a: 1, col: LIN['RGB'[i]]})), {alpha: many});
      CHIPS.forEach((w8, i) => {
        const ai = many * K.fadeIn(t, p.o3Many + 0.6 + i * 0.45, 0.3), x = 155 + i * 110, yy = 935;
        if (ai < 0.01) return;
        K.lightVenn(stage, [{x, y: yy, r: 38, a: ai, col: w8}], {gain: 0.6});
      });
    }
  });
  // ---- s04: 영(1802) — 눈 속 세 종류
  if (a4 > 0.01) withAlpha(c, a4, () => {
    eye(stage, 360, 700, 200, {rayA: K.fadeIn(t, p.o4Eye, 0.5), ray: [1, 1, 1], t});
    const q3 = K.fadeIn(t, p.o4Three, 0.5);
    // 확대한 망막: 세 가지 모양(무채색 — 무엇인지는 아직 모름)
    withAlpha(c, q3, () => {
      line(c, [[548, 700], [690, 640]], rgba(PAL.muted, 0.8), 2, {dash: [6, 6]});
      circle(c, 790, 640, 118, rgba('#141416', 0.9)); K.ring(c, 790, 640, 118, rgba(PAL.border, 1), 2);
      const shapes = [[740, 600, 0], [800, 585, 1], [850, 625, 2], [760, 665, 1], [820, 680, 0], [745, 712, 2]];
      for (const [x, y, k] of shapes) marker(c, x, y, k, 0.9 + 0.1 * Math.sin(t * 3 + x));
    });
    K.tagBox(stage, '세 종류?', 790, 790, {alpha: q3});
    K.bigNumber(stage, '1802', 790, 885, {sub: '토머스 영', alpha: K.fadeIn(t, p.o4, 0.4), size: 70});
  });
  // ---- s05: 맥스웰(1861) — 리본 → 필터 셋 → 회색 판 셋 → 같은 색 빛으로 겹쳐 비춤 → 되살린 색
  if (a5 > 0.01) withAlpha(c, a5, () => maxwellScene(stage, t, p));
  // 머리글
  K.headList(stage, t, [[ctx.scene.start, '원색(原色)', '바탕이 되는 색'], [p.o4, '1802 · 토머스 영', '눈 속에서 색을 느끼는 세 종류'], [p.o5, '1861 · 맥스웰', '필터 셋으로 찍은 첫 컬러 사진']]);
  K.captionBand(c);
}
function marker(c, x, y, k, a) {   // 세 가지 모양(무채색): 원, 세모, 네모
  c.save(); c.globalAlpha *= a; c.fillStyle = ['#CFCAC2', '#9C978F', '#6E6A64'][k]; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 2;
  c.beginPath();
  if (k === 0) c.arc(x, y, 15, 0, 6.2832); else if (k === 1) { c.moveTo(x, y - 17); c.lineTo(x + 16, y + 12); c.lineTo(x - 16, y + 12); c.closePath(); } else c.rect(x - 13, y - 13, 26, 26);
  c.fill(); c.stroke(); c.restore();
}
/** 눈 단면(무광): 흰자 구, 각막·수정체, 망막 띠. 빛 한 줄기(ray = 선형 RGB)가 수정체를 지나 망막에 닿는다(lit). */
function eye(stage, cx, cy, R, o = {}) {
  const c = stage.ctx;
  const g = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  g.addColorStop(0, '#8D8983'); g.addColorStop(1, '#4C4A47');
  circle(c, cx, cy, R, g);
  K.ring(c, cx, cy, R - 10, rgba('#2C2B2A', 0.9), 14, -1.0, 1.0);          // 망막(뒤쪽 띠)
  K.ring(c, cx, cy, R - 10, rgba('#A98C7C', 0.9), 6, -1.0, 1.0);
  c.save(); c.beginPath(); c.ellipse(cx - R + 26, cy, 34, 70, 0, 0, 6.2832); c.fillStyle = '#B9B4AC'; c.fill(); c.restore();   // 수정체
  c.save(); c.beginPath(); c.arc(cx - R + 8, cy, 82, Math.PI * 0.62, Math.PI * 1.38); c.strokeStyle = 'rgba(200,196,190,0.8)'; c.lineWidth = 4; c.stroke(); c.restore();   // 각막
  if ((o.rayA ?? 0) > 0.01) {
    const col = Mdl.css(o.ray), x0 = cx - R - 230, xL = cx - R + 26, xr = cx + R * Math.cos(0.15) - 14, yr = cy + R * Math.sin(0.15) - 14;
    lit(stage, cc => {
      cc.save(); cc.globalAlpha *= o.rayA;
      line(cc, [[x0, cy - 2], [xL, cy - 2]], col, 9); line(cc, [[xL, cy - 2], [xr, yr]], col, 7);
      line(cc, [[x0, cy - 2], [xL, cy - 2]], Mdl.css(o.ray.map(v => lerp(v, 1, 0.5))), 3);   // 밝은 심
      circle(cc, xr, yr, 9, col); cc.restore();
    }, {gain: o.gain ?? 0.7});
  }
  return [cx + R * Math.cos(0.15) - 14, cy + R * Math.sin(0.15) - 14];
}
// 리본(재현한 그림): 세로 실 × 가로 실의 칸 — 칸의 반사율 = 두 실의 평균(모형)
const WARP = ['red', 'navy', 'red', 'green', 'red', 'yellow', 'red', 'navy'], WEFT = ['red', 'green', 'red', 'white', 'red'];
const CELL = WEFT.map(a => WARP.map(b => {
  const R = Mdl.THREADS[a].map((v, i) => (v + Mdl.THREADS[b][i]) / 2), m = {plates: ['R', 'G', 'B'].map(() => 0)};
  // 판 밝기 = 필터를 지난 빛(흰 종이 대비) — model.maxwell 과 같은 계산을 이 반사율로
  const tmp = 'cell'; Mdl.THREADS[tmp] = R; const x = Mdl.maxwell(tmp); delete Mdl.THREADS[tmp];
  return x;
}));
function ribbon(stage, x, y, w, h, kind, a = 1, ch = -1) {
  const c = stage.ctx, nx = WARP.length, ny = WEFT.length, cw = w / nx, chh = h / ny;
  withAlpha(c, a, () => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cell = CELL[j][i];
      let col;
      if (kind === 'orig') col = Mdl.css(cell.orig);
      else if (kind === 'recon') col = Mdl.css(cell.recon);
      else { const v = cell.plates[ch]; col = Mdl.css([v, v, v]); }
      c.fillStyle = col; c.fillRect(x + i * cw, y + j * chh, cw + 0.6, chh + 0.6);
    }
    rect(c, x, y, w, h, 4, null, rgba('#000', 0.5), 2);
  });
}
function maxwellScene(stage, t, p) {
  const c = stage.ctx, cols = [600, 750, 900], fy = 486, py = 540, pw = 120, ph = 84;
  ribbon(stage, 90, 450, 360, 170, 'orig');
  K.tagBox(stage, '재현한 그림', 270, 650, {size: 24});
  K.bigNumber(stage, '1861', 270, 760, {sub: '맥스웰', size: 70});
  const qF = K.fadeIn(t, p.o5Filter, 0.4);
  ['R', 'G', 'B'].forEach((k, i) => {
    const x = cols[i];
    // 필터(색유리 — 빛을 내지 않음, 무광): 색 = 그 원색의 화면 색을 어둡게
    withAlpha(c, qF, () => { circle(c, x, fy, 34, Mdl.css(LIN[k].map(v => v * 0.55 + 0.04))); K.ring(c, x, fy, 34, rgba('#000', 0.6), 3); });
    const shot = K.fadeIn(t, p.o5Shot + i * 0.35, 0.25);
    if (shot > 0.01) ribbon(stage, x - pw / 2, py, pw, ph, 'plate', shot, i);
  });
  K.tagBox(stage, '필터 셋', 750, 436 + 4, {alpha: qF, size: 24});
  // 같은 색 빛으로 겹쳐 비춤: 판마다 빛줄기(lit) → 화면 한 곳에 판 밝기 × 원색이 더해진다
  const shine = K.fadeIn(t, p.o5Shine, 0.8), sx = 500, sy = 800, sw = 420, sh = 190;
  if (shine > 0.01) {
    K.wall(stage, sx - 20, sy - 20, sw + 40, sh + 40);
    ['R', 'G', 'B'].forEach((k, i) => {
      const x = cols[i], col = Mdl.css(LIN[k]);
      lit(stage, cc => { cc.save(); cc.globalAlpha *= 0.22 * shine; cc.beginPath(); cc.moveTo(x - pw / 2 + 8, py + ph); cc.lineTo(x + pw / 2 - 8, py + ph); cc.lineTo(sx + sw - 30, sy + 10); cc.lineTo(sx + 30, sy + 10); cc.closePath(); cc.fillStyle = col; cc.fill(); cc.restore(); }, {gain: 0.3});
    });
    // 되살린 색 = 판 세 장의 밝기만큼 세 원색 빛을 더한 것(계산) — 빛이므로 lit
    const nx = WARP.length, ny = WEFT.length, cw = sw / nx, chh = sh / ny;
    lit(stage, cc => {
      cc.save(); cc.globalAlpha *= shine;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = CELL[j][i].plates; cc.fillStyle = Mdl.css(v.map((x, k) => x * Math.min(1, shine * 1.2 - k * 0.1))); cc.fillRect(sx + i * cw, sy + j * chh, cw + 0.6, chh + 0.6); }
      cc.restore();
    }, {gain: 0.5});
    K.tagBox(stage, '겹쳐 비춘 색', sx + sw / 2, sy + sh + 46, {alpha: K.fadeIn(t, p.o5Color, 0.4), size: 26});
  }
}

// =====================================================================================================
// eye — 원뿔세포 세 종류, 파장마다의 반응, 조건 등색
// =====================================================================================================
// 망막 확대의 원뿔세포 모자이크(L:M:S ≈ 10:5:1 에 가깝게 — 자리와 종류는 정해 둔 모형)
const MOSAIC = (() => {
  const out = [], kinds = 'LLMLMLLSLMLLMLMLLMSL';
  for (let i = 0; i < 20; i++) { const a = i * 2.39996, r = 22 * Math.sqrt(i + 0.6); out.push([Math.cos(a) * r, Math.sin(a) * r, kinds[i]]); }
  return out;
})();
function eyeScene(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  // 빛 한 줄기의 파장: 긴 → 중간 → 짧은 → 훑기 — 조건 등색 구간(s08)은 노란 빛 하나 / 빨강+초록
  let lam = 564, hi = null;
  if (t >= p.e7M) lam = lerp(564, 534, smooth((t - p.e7M) / 0.5));
  if (t >= p.e7S) lam = lerp(534, 420, smooth((t - p.e7S) / 0.6));
  if (t >= p.e7Ratio) lam = lerp(420, 680, smooth((t - p.e7Ratio) / Math.max(1, p.e8 - p.e7Ratio - 0.4)));
  if (t >= p.e7L - 0.1 && t < p.e7M) hi = 'L'; else if (t >= p.e7M && t < p.e7S) hi = 'M'; else if (t >= p.e7S && t < p.e7Ratio) hi = 'S';
  const on = K.fadeIn(t, p.e7L - 0.4, 0.4), metQ = K.fadeIn(t, p.e8 - 0.2, 0.5);
  const lineSpec = Mdl.spec(l => Math.exp(-0.5 * ((l - lam) / 4) ** 2));
  const read = K.readLight(lineSpec.map(v => v * 0.9), Mdl.WHITE_LIGHT);
  const kk = 0.85 / Math.max(...read.seen, 1e-6);                 // 보이는 색의 밝기를 맞춤(같은 배율을 막대에도)
  const R1 = {spec: read.spec.map(v => v * kk), bars: read.bars.map(v => v * kk), seen: read.seen.map(v => v * kk)};
  // 조건 등색 두 빛 — 같은 배율(model.METAMER_K)
  const yel = K.readLight(Mdl.YELLOW_LINE.map(v => v * Mdl.METAMER_K)), mixL = K.readLight(Mdl.METAMER_SPEC.map(v => v * Mdl.METAMER_K));
  withAlpha(c, a0, () => {
    const rayCol = metQ > 0.5 ? yel.seen : R1.seen;
    withAlpha(c, 1 - metQ, () => {
      const [rx, ry] = eye(stage, 330, 700, 190, {rayA: on, ray: rayCol.map(v => Math.min(1, v)), t});
      // 망막 확대: 원뿔세포(무광, 세 종류는 L·M·S 글자로) — 반응한 만큼 끝이 밝아진다(신호, lit)
      const ix = 770, iy = 660, ir = 150, qa = K.fadeIn(t, p.e6Cone, 0.5);
      withAlpha(c, qa, () => {
        line(c, [[rx, ry], [ix - ir, iy + 20]], rgba(PAL.muted, 0.8), 2, {dash: [6, 6]});
        circle(c, ix, iy, ir, rgba('#141416', 0.92)); K.ring(c, ix, iy, ir, rgba(PAL.border, 1), 2);
        const resp = {L: R1.bars[0], M: R1.bars[1], S: R1.bars[2]};
        for (const [dx, dy, k] of MOSAIC) {
          const x = ix + dx * 1.15, y = iy + dy * 1.15;
          circle(c, x, y, 15, k === 'S' ? '#6E6A64' : k === 'M' ? '#9C978F' : '#C3BEB6');
          const v = clamp(resp[k] * 1.4) * on;
          if (v > 0.02) lit(stage, cc => { circle(cc, x, y, 9 * Math.sqrt(v), rgba('#FFF6E8', clamp(v))); }, {gain: 0.4});
          stage.text(k, x, y + 1, {size: 24, weight: 700, color: '#1A1A1C', align: 'center'});
        }
      });
      K.tagBox(stage, '원뿔세포 세 종류', ix, iy + ir + 40, {alpha: qa, size: 26});
      if (on > 0.01) K.bigNumber(stage, `${Math.round(lam)} nm`, 770, 950 - 0, {size: 56, alpha: on * K.fadeOut(t, p.e8 - 0.5, 0.3), color: PAL.warmHi});
    });
    // 조건 등색: 왼쪽 = 한 가지 파장의 노란 빛, 오른쪽 = 빨강 + 초록 빛을 섞은 빛. 화면 색은 같은 계산에서 같게 나온다.
    if (metQ > 0.01) withAlpha(c, metQ, () => {
      K.wall(stage, 80, 450, 920, 520);
      const qy = K.fadeIn(t, p.e8Yellow, 0.4), qm = K.fadeIn(t, p.e8Mix, 0.4);
      const yl = yel.seen.map(v => v * qy), mx = mixL.seen.map(v => v * qm);
      K.lightVenn(stage, [{x: 320, y: 690, r: 150, a: 1, col: yl}], {gain: qy});
      K.lightVenn(stage, [{x: 760, y: 690, r: 150, a: 1, col: mx}], {gain: qm});
      K.tagBox(stage, '한 가지 파장의 노란 빛', 320, 890, {alpha: qy, size: 26});
      K.tagBox(stage, '빨강 + 초록', 760, 890, {alpha: qm, size: 26});
      const same = K.fadeIn(t, p.e8Same, 0.3);
      K.tagBox(stage, '세 세포의 반응이 같다', 540, 950, {alpha: same, size: 26, color: PAL.warm});
    });
    // 각주 한 줄(2026-12-08 대본 검수의 화면 지시)
    stage.text('세 세포의 감도 곡선은 모형 · 봉우리 자리만 실측', 540, 1000, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...K.so});
  });
  // 계기
  const gOn = K.fadeIn(t, ctx.scene.start + 0.2, 0.5);
  if (metQ < 0.5) K.gauge(stage, {alpha: gOn, spec: on > 0.01 ? R1.spec.map(v => v * on) : null, k: 1, bars: R1.bars.map(v => v * on), seen: on > 0.01 ? R1.seen.map(v => v * on) : null, hiCone: hi, cones: 0.95});
  else K.gauge(stage, {alpha: gOn, spec: yel.spec.map(v => v * K.fadeIn(t, p.e8Yellow, 0.4)), spec2: K.fadeIn(t, p.e8Mix, 0.4) > 0.01 ? mixL.spec : null, k: 1, bars: yel.bars.map(v => v * K.fadeIn(t, p.e8Yellow, 0.4)), bars2: mixL.bars.map(v => v * K.fadeIn(t, p.e8Mix, 0.4)), seen: yel.seen, seen2: K.fadeIn(t, p.e8Mix, 0.4) > 0.5 ? mixL.seen : null, cones: 0.6});
  K.headList(stage, t, [[ctx.scene.start, '망막의 원뿔세포', '세 세포의 반응 비율이 색'], [p.e8 - 0.2, '조건 등색', '스펙트럼이 달라도 같은 색']]);
  K.captionBand(c);
}

// =====================================================================================================
// add — 빛의 삼원색: 어둠 위에 등 셋, 원반이 더해짐. s12 휴대전화 화면의 부화소
// =====================================================================================================
const AV = {cx: 540, cy: 770, r: 158, off: 0.56};
const LAMPS = [[340, 478], [540, 478], [740, 478]];
function lampBody(stage, x, y, on, col, dir) {
  const c = stage.ctx;
  c.save(); c.translate(x, y); c.rotate(dir);
  rect(c, -26, -34, 52, 56, 8, '#5A5C61'); rect(c, -26, -34, 52, 18, 8, '#74767C');
  c.restore();
  if (on > 0.01) lit(stage, cc => { cc.save(); cc.translate(x, y); cc.rotate(dir); cc.globalAlpha *= on; cc.fillStyle = Mdl.css(col); cc.fillRect(-20, 20, 40, 8); cc.fillStyle = 'rgba(255,255,255,0.7)'; cc.fillRect(-10, 22, 20, 4); cc.restore(); }, {gain: 0.6});
}
function addScene(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  const onR = step(t, p.a10R, 0.4), onG = step(t, p.a10G, 0.4), onB = step(t, p.a10B, 0.4);
  const phone = K.fadeIn(t, p.a12 - 0.3, 0.6);
  const pos = K.trio(AV.cx, AV.cy, AV.r, AV.off, 0);
  // 추적 칸: 노랑(R∩G) → 청록(G∩B) → 자홍(B∩R) → 흰색(셋)
  let mask = 0; if (t >= p.a10R) mask = 1; if (t >= p.a10Y) mask = 3; if (t >= p.a10C) mask = 6; if (t >= p.a10BR) mask = 5; if (t >= p.a11All) mask = 7;
  withAlpha(c, a0 * (1 - phone), () => {
    K.wall(stage, 70, 440, 940, 580);
    const ons = [onR, onG, onB];
    ons.forEach((on, i) => {
      const [lx, ly] = LAMPS[i], [sx, sy] = pos[i], dir = Math.atan2(sx - lx, -(sy - ly)) - Math.PI;
      if (on > 0.01) lit(stage, cc => { cc.save(); cc.globalAlpha *= 0.13 * on; cc.beginPath(); cc.moveTo(lx - 14, ly + 20); cc.lineTo(lx + 14, ly + 20); cc.lineTo(sx + AV.r * 0.9, sy); cc.lineTo(sx - AV.r * 0.9, sy); cc.closePath(); cc.fillStyle = Mdl.css(LIN['RGB'[i]]); cc.fill(); cc.restore(); }, {gain: 0.25});
    });
    K.lightVenn(stage, pos.map((q, i) => ({x: q[0], y: q[1], r: AV.r, a: ons[i], col: LIN['RGB'[i]]})));
    ons.forEach((on, i) => { const [lx, ly] = LAMPS[i], [sx, sy] = pos[i]; lampBody(stage, lx, ly, on, LIN['RGB'[i]], Math.atan2(-(sx - lx), sy - ly)); });
    const rp = K.regionPoint(pos, AV.r, mask);
    if (rp && t >= p.a10Y - 0.1) {
      K.tracer(c, rp[0], rp[1], 26, K.fadeIn(t, p.a10Y - 0.1, 0.3));
      const names = {3: '노랑', 6: '청록(사이안)', 5: '자홍(마젠타)', 7: '흰색'};
      const nm = names[mask]; if (nm) { const lx = rp[0] < 540 ? rp[0] - 150 : rp[0] + 150; K.tag(stage, nm, rp[0] + (rp[0] < 540 ? -26 : 26), rp[1], Math.max(170, Math.min(890, mask === 7 ? 540 : lx)), mask === 7 ? 986 : rp[1] + (mask === 6 ? 150 : -160), {size: 26}); }
    }
  });
  // s12: 휴대전화와 확대한 부화소 — 부화소 세기 w → 화면에 보이는 색 = 그 합(계산)
  const W8 = [[1, 0.45, 0], [0.55, 0, 1], [0, 0.8, 0.6], [1, 0.75, 0.2], [0.3, 0.6, 1], [1, 0.25, 0.55], [0.6, 1, 0.2]];
  const k = Math.max(0, (t - p.a12Bright) / 1.1) + Math.max(0, (t - p.a12Many)) * 1.4;
  const i0 = Math.floor(k) % W8.length, i1 = (i0 + 1) % W8.length, f = smooth(k - Math.floor(k));
  const wv = t < p.a12Bright ? W8[0] : W8[i0].map((v, j) => lerp(v, W8[i1][j], f));
  if (phone > 0.01) withAlpha(c, phone * a0, () => {
    // 휴대전화(무광 몸통) — 화면 가운데 칸이 wv 색
    const px = 650, py = 470, pw = 270, ph = 520;
    rect(c, px, py, pw, ph, 36, '#3B3C40', rgba('#000', 0.7), 3);
    rect(c, px + 16, py + 22, pw - 32, ph - 44, 22, '#0B0B0D');
    lit(stage, cc => { rect(cc, px + 34, py + 120, pw - 68, 200, 14, Mdl.css(wv)); }, {gain: 0.5});
    // 확대 원: 부화소(빨강·초록·파랑 세로 막대)의 밝기 = wv
    const zx = 330, zy = 700, zr = 210, zq = K.fadeIn(t, p.a12Zoom, 0.6);
    withAlpha(c, zq, () => {
      line(c, [[zx + zr * 0.7, zy - zr * 0.7], [px + 60, py + 140]], rgba(PAL.muted, 0.8), 2, {dash: [6, 6]});
      line(c, [[zx + zr * 0.7, zy + zr * 0.7], [px + 60, py + 300]], rgba(PAL.muted, 0.8), 2, {dash: [6, 6]});
      circle(c, zx, zy, zr, '#060607');
      c.save(); c.beginPath(); c.arc(zx, zy, zr - 2, 0, 6.2832); c.clip();
      lit(stage, cc => {
        cc.save(); cc.beginPath(); cc.arc(zx, zy, zr - 2, 0, 6.2832); cc.clip();
        const cell = 78, bw = 20;
        for (let gy = -3; gy <= 3; gy++) for (let gx2 = -3; gx2 <= 3; gx2++) {
          const x0 = zx + gx2 * cell - cell / 2 + 8, y0 = zy + gy * cell - cell / 2 + 6;
          [0, 1, 2].forEach(j => { const col = [0, 0, 0]; col[j] = wv[j]; cc.fillStyle = Mdl.css(col); cc.fillRect(x0 + j * (bw + 4), y0, bw, cell - 14); });
        }
        cc.restore();
      }, {gain: 0.55});
      c.restore();
      K.ring(c, zx, zy, zr, rgba(PAL.border, 1), 3);
      K.tracer(c, px + pw / 2, py + 220, 30, zq);
    });
    K.tagBox(stage, '부화소: 빨강 · 초록 · 파랑', 330, 948, {alpha: K.fadeIn(t, p.a12Dots, 0.4), size: 26});
  });
  // 계기: 추적 칸(또는 부화소 세기)의 스펙트럼 = 원색 빛의 합
  let rd;
  if (phone > 0.5) rd = readRGB(...wv);
  else { const m = [mask & 1, (mask >> 1) & 1, (mask >> 2) & 1], ons = [onR, onG, onB]; rd = readRGB(m[0] * ons[0], m[1] * ons[1], m[2] * ons[2]); }
  K.gauge(stage, {alpha: K.fadeIn(t, ctx.scene.start + 0.2, 0.5), spec: rd.spec, k: KL, bars: rd.bars, seen: rd.seen, cones: 0.7});
  K.headList(stage, t, [[ctx.scene.start, '빛의 삼원색 · 더하기', '어둠 위에 빛을 더한다'], [p.a12 - 0.2, '휴대전화 화면', '작은 점 셋의 밝기로 색을 낸다']]);
  K.captionBand(c);
}

// =====================================================================================================
// sub — 색의 삼원색: 흰 등 아래 흰 종이, 잉크가 한 띠씩 삼킴. 겹침 = 곱
// =====================================================================================================
const SV = {cx: 540, cy: 760, r: 150, off: 0.56};
function lampWhite(stage, x, y, on) {
  const c = stage.ctx;
  rect(c, x - 60, y - 24, 120, 40, 10, '#5A5C61'); rect(c, x - 60, y - 24, 120, 14, 10, '#74767C');
  if (on > 0.01) {
    lit(stage, cc => { cc.save(); cc.globalAlpha *= on; cc.fillStyle = '#FFFFFF'; cc.fillRect(x - 50, y + 14, 100, 7); cc.restore(); }, {gain: 0.7});
    lit(stage, cc => { cc.save(); cc.globalAlpha *= 0.07 * on; cc.beginPath(); cc.moveTo(x - 50, y + 20); cc.lineTo(x + 50, y + 20); cc.lineTo(x + 380, y + 80); cc.lineTo(x - 380, y + 80); cc.closePath(); cc.fillStyle = '#FFFFFF'; cc.fill(); cc.restore(); }, {gain: 0.2});
  }
}
function subScene(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  const lamp = step(t, p.b13White - 0.2, 0.4), qC = step(t, p.b13Take, 0.4), qM = step(t, p.b14M, 0.4), qY = step(t, p.b14Y, 0.4);
  const pos = K.trio(SV.cx, SV.cy, SV.r, SV.off, 0);
  let mask = 0; if (t >= p.b14C) mask = 1; if (t >= p.b14M) mask = 2; if (t >= p.b14Y) mask = 4; if (t >= p.b15CY) mask = 5; if (t >= p.b15All) mask = 7;
  withAlpha(c, a0, () => {
    // 등이 꺼져 있을 때 종이는 어둡다(반사할 빛이 없다)
    K.paper(stage, 110, 520, 860, 480, 1);
    if (lamp < 1) withAlpha(c, 1 - lamp, () => rect(c, 110, 520, 860, 480, 14, 'rgba(10,10,12,0.9)'));
    lampWhite(stage, 540, 462, lamp);
    K.inkVenn(stage, pos.map((q, i) => ({x: q[0], y: q[1], r: SV.r, a: [qC, qM, qY][i] * lamp})), INK8);
    K.tag(stage, '청록(사이안)', pos[0][0] - SV.r * 0.6, pos[0][1] - SV.r * 0.55, 230, 560, {alpha: qC, size: 24});
    K.tag(stage, '자홍(마젠타)', pos[1][0] + SV.r * 0.6, pos[1][1] - SV.r * 0.55, 850, 560, {alpha: qM, size: 24});
    K.tag(stage, '노랑', pos[2][0] + SV.r * 0.75, pos[2][1] + SV.r * 0.3, 860, 930, {alpha: qY, size: 24});
    K.tagBox(stage, '이상적인 잉크(모형)', 250, 962, {alpha: K.fadeIn(t, p.b15CY - 0.3, 0.4), size: 24});
    const rp = K.regionPoint(pos, SV.r, mask);
    if (rp && t >= p.b14C - 0.1) {
      K.tracer(c, rp[0], rp[1], 26, K.fadeIn(t, p.b14C - 0.1, 0.3));
      if (mask === 5) K.tagBox(stage, '초록만 남음', rp[0] - 10, rp[1] + 80, {alpha: K.fadeIn(t, p.b15Green, 0.3), size: 24});
      if (mask === 7) K.tagBox(stage, '남는 빛 없음', 540, 640, {alpha: K.fadeIn(t, p.b15Black, 0.3), size: 24, color: PAL.warm});
    }
  });
  // 계기: 추적 칸에서 되돌아온 빛(흰 등 × 반사율의 곱). 잔상 = 흰 종이에서 돌아온 빛
  const names = ['C', 'M', 'Y'].filter((_, i) => mask & (1 << i));
  const rd = lamp < 0.01 ? null : readInk(Mdl.INK, mask ? names : []);
  K.gauge(stage, {alpha: K.fadeIn(t, ctx.scene.start + 0.2, 0.5), spec: rd ? rd.spec.map(v => v * lamp) : null, ghost: mask ? LAMP_SPEC : null, k: KB, bars: rd ? rd.bars.map(v => v * lamp) : [0, 0, 0], seen: rd ? rd.seen.map(v => v * lamp) : null, cones: 0.7});
  K.headList(stage, t, [[ctx.scene.start, '색의 삼원색 · 빼기', '흰 빛에서 빼낸다'], [p.b14Eat - 0.2, '색의 삼원색 · 빼기', '잉크는 빛을 한 띠씩 삼킨다'], [p.b15CY - 0.2, '색의 삼원색 · 빼기', '겹치면 남는 빛만 돌아온다']]);
  K.captionBand(c);
}

// =====================================================================================================
// pair — 짝(빛의 원색 둘의 합 = 물감의 원색 하나), 실제 잉크와 검정 잉크, 빨강·파랑은 섞어서 만든다
// =====================================================================================================
const PL = {cx: 290, cy: 700, r: 112, off: 0.56}, PI = {cx: 790, cy: 700, r: 112, off: 0.56};
const KINK = Mdl.reflLin(Mdl.spec(() => 0.03));
function pairScene(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  const posL = K.trio(PL.cx, PL.cy, PL.r, PL.off, 0), posI = K.trio(PI.cx, PI.cy, PI.r, PI.off, 0);
  const real = step(t, p.p17Real, 0.8), kIn = step(t, p.p17K, 0.6), s18 = K.fadeIn(t, p.p18 - 0.2, 0.4);
  const T8 = INK8.map((v, i) => v.map((x, j) => lerp(x, REAL8[i][j], real * (1 - s18))));
  withAlpha(c, a0, () => {
    K.wall(stage, 70, 520, 440, 370, 1 - 0.6 * s18);
    withAlpha(c, 1 - 0.6 * s18, () => K.lightVenn(stage, posL.map((q, i) => ({x: q[0], y: q[1], r: PL.r, a: 1, col: LIN['RGB'[i]]}))));
    K.paper(stage, 570, 520, 440, 370);
    K.inkVenn(stage, posI.map(q => ({x: q[0], y: q[1], r: PI.r, a: 1})), T8);
    stage.text('빛', PL.cx, 500, {size: 28, weight: 700, color: PAL.muted, align: 'center'});
    stage.text('물감', PI.cx, 500, {size: 28, weight: 700, color: PAL.muted, align: 'center'});
    // 짝: 빛의 R∩G(노랑) → 물감의 노랑, G∩B(청록) → 청록, B∩R(자홍) → 자홍
    const links = [[3, 2], [6, 0], [5, 1]];
    const la = K.fadeOut(t, p.p17 - 0.3, 0.4);
    links.forEach(([m, inkI], i) => {
      const q = clamp((t - p.p16Links[i]) / 0.6); if (q <= 0 || la <= 0.01) return;
      const a = K.regionPoint(posL, PL.r, m), b = K.regionPoint(posI, PI.r, 1 << inkI), mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 150 + i * 60];
      const pts = []; for (let k = 0; k <= 24 * q; k++) { const u = k / 24; pts.push([(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mid[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * mid[1] + u * u * b[1]]); }
      withAlpha(c, la, () => { line(c, pts, 'rgba(8,8,10,0.8)', 7); line(c, pts, PAL.warm, 3.5); circle(c, a[0], a[1], 7, PAL.warm); if (q >= 1) circle(c, b[0], b[1], 7, PAL.warm); });
    });
    K.tagBox(stage, '노랑 = 빨강 + 초록', 540, 960, {alpha: la * K.fadeIn(t, p.p16Links[0] + 0.5, 0.3) * K.fadeOut(t, p.p16Links[1] + 0.5, 0.2), size: 26});
    K.tagBox(stage, '청록(사이안) = 초록 + 파랑', 540, 960, {alpha: la * K.fadeIn(t, p.p16Links[1] + 0.7, 0.3) * K.fadeOut(t, p.p16Links[2] + 0.5, 0.2), size: 26});
    K.tagBox(stage, '자홍(마젠타) = 파랑 + 빨강', 540, 960, {alpha: la * K.fadeIn(t, p.p16Links[2] + 0.7, 0.3), size: 26});
    // s17: 실제 잉크(모형 계산) → 탁한 갈색 → 검정 잉크(K)
    const a17 = K.win(t, p.p17Real - 0.2, p.p18 - 0.3, 0.4);
    K.tagBox(stage, '실제 잉크(모형 계산)', PI.cx, 960, {alpha: a17, size: 26});
    const cen = K.regionPoint(posI, PI.r, 7);
    if (a17 > 0.01) {
      K.tracer(c, cen[0], cen[1], 22, a17);
      K.tagBox(stage, '탁한 갈색', cen[0] - 200, cen[1] + 10, {alpha: a17 * K.fadeIn(t, p.p17Brown, 0.3), size: 24});
      // 검정 잉크 원반이 오른쪽에서 들어와 가운데에 놓인다(계산 색: 반사율 0.03)
      const kx = lerp(1060, cen[0], easeInOut(kIn)), kr = 46;
      if (kIn > 0.001) withAlpha(c, a17, () => { circle(c, kx, cen[1], kr, Mdl.css(KINK)); K.ring(c, kx, cen[1], kr, rgba('#000', 0.5), 2); });
      K.tagBox(stage, '검정(K)', kx, cen[1] + 80, {alpha: a17 * K.fadeIn(t, p.p17K + 0.4, 0.3), size: 24});
    }
    // s18: 자홍 + 노랑 = 빨강, 청록 + 자홍 = 파랑(이상적인 잉크로 계산한 칸)
    if (s18 > 0.01) {
      const rM = K.regionPoint(posI, PI.r, 6), rB = K.regionPoint(posI, PI.r, 3);
      const qr = K.fadeIn(t, p.p18R, 0.3), qb = K.fadeIn(t, p.p18R + 0.9, 0.3);
      K.tracer(c, rM[0], rM[1], 20, qr * s18); K.tracer(c, rB[0], rB[1], 20, qb * s18);
      K.tag(stage, '빨강 = 자홍 + 노랑', rM[0] + 14, rM[1] + 10, 830, 960, {alpha: qr * s18, size: 24});
      K.tag(stage, '파랑 = 청록 + 자홍', rB[0] - 10, rB[1] - 14, 440, 960, {alpha: qb * s18, size: 24});
      const qe = K.fadeIn(t, p.p18Exact, 0.4) * s18;
      K.tagBox(stage, '청록(사이안)', posI[0][0] - 40, 560, {alpha: qe, size: 24});
      K.tagBox(stage, '자홍(마젠타)', posI[1][0] + 30, 560, {alpha: qe, size: 24});
      K.tagBox(stage, '노랑', posI[2][0], 852, {alpha: qe, size: 24});
    }
  });
  // 계기: s16 은 짝의 칸(빛의 합), s17 은 실제 잉크 셋이 겹친 칸(잔상 = 이상적인 잉크), s18 은 끔
  let gs = null;
  if (t < p.p17Real - 0.2) {
    const i = t < p.p16Links[1] ? 0 : t < p.p16Links[2] ? 1 : 2, m = [[1, 1, 0], [0, 1, 1], [1, 0, 1]][i];
    const rd = readRGB(...m); gs = {spec: rd.spec, k: KL, bars: rd.bars, seen: rd.seen};
  } else {
    const ideal = readInk(Mdl.INK, ['C', 'M', 'Y']), rl = readInk(Mdl.INK_REAL, ['C', 'M', 'Y']);
    let rd = mixRead(ideal, rl, real);
    if (kIn > 0) { const kk = 1 - 0.97 * kIn; rd = {spec: rd.spec.map(v => v * kk), bars: rd.bars.map(v => v * kk), seen: rd.seen.map(v => v * kk)}; }
    gs = {spec: rd.spec, ghost: readInk(Mdl.INK, []).spec, k: KB, bars: rd.bars, seen: rd.seen};
  }
  K.gauge(stage, {alpha: K.fadeIn(t, ctx.scene.start + 0.2, 0.5) * (1 - s18), ...gs, cones: 0.6});
  K.headList(stage, t, [[ctx.scene.start, '두 삼원색은 짝', '빛의 원색 둘 = 물감의 원색 하나'], [p.p17 - 0.2, '인쇄', '실제 잉크와 검정 잉크'], [p.p18 - 0.2, '흔한 이름', '빨강, 노랑, 파랑?']]);
  K.captionBand(c);
}

// =====================================================================================================
// close — 빛은 더하고(흰색), 물감은 뺀다(검정). 결론 글 + 끝 한 줄
// =====================================================================================================
function closeScene(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  const qL = easeInOut((t - p.c19Add) / 1.2), qI = easeInOut((t - p.c19Sub) / 1.2);
  const posL = K.trio(295, 790, 128, 0.5, 1 - qL, 1.0), posI = K.trio(785, 790, 128, 0.5, 1 - qI, 1.0);
  withAlpha(c, a0, () => {
    K.wall(stage, 60, 560, 470, 440);
    K.lightVenn(stage, posL.map((q, i) => ({x: q[0], y: q[1], r: 128 * 0.82, a: 1, col: LIN['RGB'[i]]})));
    K.paper(stage, 550, 560, 470, 440);
    K.inkVenn(stage, posI.map(q => ({x: q[0], y: q[1], r: 128 * 0.82, a: 1})), INK8);
    stage.text('더하기', 295, 1040, {size: 28, weight: 700, color: PAL.muted, align: 'center'});
    stage.text('빼기', 785, 1040, {size: 28, weight: 700, color: PAL.muted, align: 'center'});
  });
  K.closing(stage, K.fadeIn(t, p.c19 + 0.2, 0.6), K.fadeIn(t, p.c19 + 0.8, 0.5));
  K.captionBand(c);
}

export const scenes = {hook, origin, eye: eyeScene, add: addScene, sub: subScene, pair: pairScene, close: closeScene};
