// 79 뇌의 용량과 시냅스 — 2D 장면 셋: origin(s02~s05) · count(s06~s07) · capacity(s17~s21). PLAN.md 11절 + 맨 끝 '대본 검수 뒤 고친 것'.
//
// 문법: 무광 덩어리(세포체 = 두 톤 면, 가지 = 굵기가 줄어드는 채운 다각형), 빛나는 것은 신호뿐(시냅스 점의 불빛, 축삭의 신호 점,
// 계기 끝점 — lit() 안에 밝은 심 + 색, 후광은 질감 층이 만든다). 보내는 세포 = PAL.pre 계열, 받는 세포 = PAL.post 계열.
// 같은 시계: 모든 시각은 타임라인의 문장·낱말 시각에서 계산한다(sched(tl)) — 화면·계기·소리(sounds2d)가 같은 표를 읽는다.
// 세계 = 계기: 계수기의 수 ∝ 켜진 점의 수, 줌 자의 눈금·배율 = 4000^k, 비트 자의 표식 = 밝힌 칸의 수, 저장 막대 = 로그 자의 값.
//
// 수치(PLAN·brief 그대로): 20 nm, 머리카락 약 0.08 mm(×4,000), 860억, 100조+, 34 × 34 = 1,156 격자(100조 ÷ 860억 ≈ 1,160),
// 26단계(부피 60배를 등비로 — 이웃 칸의 지름 비 60^(1/75) ≈ 1.056), 2단계 = 1비트 … 32 = 5비트, 26 ≈ 4.7비트,
// 연구진의 어림 약 1 PB, 256 GB × 약 4,000대(80 × 50), 시냅스 100조 개로 잡으면 약 60 TB(4.7비트 × 10^14 ≈ 59 TB).
//
// 단순화(README 에 옮길 것):
//  - origin 의 두 신경세포는 그림이다(세포체 지름 약 120 px). 줌 자(배율)는 그림과 따로 도는 계기다 — 그림은 시냅스 고리 속으로
//    들어가며 흑백 단면(3D 모형을 흑백으로 누른 것, 없으면 임시 회색 그림)으로 넘어가고, 자가 ×1 → ×4,000 을 센다.
//  - count 의 켜지는 점 240개는 '약 7,000'을 줄여 그린 것이고, 34 × 34 격자는 세포 하나당 시냅스 수(100조 ÷ 860억)를 그린 것이다.
//  - capacity 의 덩이 40개와 상자는 그림이다(실제 복원 자료가 아님). 저장 막대의 1 PB 는 연구진의 어림이고, 곱셈으로 그리지 않는다.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit,
} from '../../pipeline/render/index.mjs';
import {poly, ring, rng, easeOut} from '../../pipeline/render/draw.mjs';
import {PAL, CORE, so, fadeIn, fadeOut, win, unlitRect, uText, label, note, tag, bigNumber} from './kit.mjs';

const TAU = Math.PI * 2;

// =====================================================================================================
// 같은 시계 — 타임라인에서 장면의 모든 사건 시각을 한 번 계산한다
// =====================================================================================================
const CACHE = new WeakMap();
const warned = new Set();
function wordAt(tl, sid, word, fallbackFrac = 0) {
  try { return tl.wordStart(sid, word); } catch {
    const key = sid + ':' + word;
    if (!warned.has(key)) { warned.add(key); console.warn(`[scenes2d] 낱말 '${word}' 을 ${sid} 에서 찾지 못함 — 문장 비율 ${fallbackFrac} 로 대신`); }
    const s = tl.sentence(sid); return lerp(s.start, s.end, fallbackFrac);
  }
}

export function sched(tl) {
  if (CACHE.has(tl)) return CACHE.get(tl);
  const S = id => tl.sentence(id), w = (id, word, f) => wordAt(tl, id, word, f);
  const sc = id => tl.scene(id);
  // ---------------- origin ----------------
  const o = {start: sc('origin').start, end: sc('origin').end};
  o.s02 = S('s02'); o.s03 = S('s03'); o.s04 = S('s04'); o.s05 = S('s05');
  {
    const a = w('s02', '붙어', 0.2), b = o.s02.end - 0.5;
    o.sep = [0, 1, 2, 3].map(i => lerp(a, b, i / 3));               // 맞닿은 곳이 차례로 떨어지는 시각(4곳) — 문장 끝까지 고르게
    o.sepDur = 0.7;
    o.reveal0 = o.start; o.reveal1 = Math.max(o.start + 1.2, a - 0.1);   // 세포가 세포체에서 가지 끝으로 그려짐(신경세포들은 …)
    o.sigStart = o.s03.start + 0.15;                                 // 신호 점이 축삭을 따라 내려옴
    o.ring = w('s03', '자리에', 0.55);                               // 추적 고리
    o.sigArrive = o.ring;                                            // 신호가 끝(고리)에 닿는 시각
    o.name = w('s03', '시냅스라는', 0.65);                           // 이름표 '시냅스 · 1897 셰링턴'
    o.cross = o.sigArrive + 0.15;                                    // 틈을 건넘(작은 점들)
    o.sigPost = o.cross + 0.45;                                      // 받는 세포의 가지를 따라
    o.sigEnd = Math.min(o.sigPost + 1.8, o.s04.start + 0.6);
    o.wordIn = o.s04.start - 0.1;                                    // syn · haptein 이 좌우에서 다가옴
    o.wordMeet = Math.max(o.wordIn + 1.0, w('s04', '붙잡는다는', 0.6));   // 맞물림
    o.wordMerge = o.wordMeet + 0.35;                                 // synapse 가 됨
    o.rulerIn = o.s05.start - 0.25;
    o.near0 = o.rulerIn;                                             // 줌 전: 그림이 틈(고리) 쪽으로 천천히 다가감
    o.zoom0 = w('s05', '머리카락', 0.3);                             // 줌 자: ×1 → ×4,000
    o.zoom1 = Math.max(o.zoom0 + 2.2, w('s05', '보이지', 0.8));
    o.land0 = o.zoom1 + 0.25; o.land1 = o.land0 + 0.8;               // 자가 틈 위로 내려앉음(20 nm)
    o.emNote = w('s05', '보통', 0.7);                                // '전자현미경으로 본 단면'
  }
  // ---------------- count ----------------
  const n = {start: sc('count').start, end: sc('count').end, s06: S('s06'), s07: S('s07')};
  {
    n.dots0 = Math.max(n.start + 0.2, w('s06', '시냅스가', 0.2) - 0.1);
    n.brain = w('s06', '뇌', 0.55);
    n.dots1 = n.brain - 0.25;                                        // 240점이 다 켜짐(계수기 약 7,000)
    n.out0 = n.brain; n.out1 = n.brain + 1.0;                        // 세포가 점 하나로 물러남
    n.grid0 = Math.max(n.out1 - 0.1, w('s06', '백조', 0.75) - 0.15); // 1,156점 격자가 채워짐
    n.grid1 = Math.max(n.grid0 + 1.6, n.s06.end + 0.3);
    n.dim = w('s07', '세포의 수가', 0.2);                            // 세포 점이 회색으로
    n.link = w('s07', '잇는', 0.45);                                 // 세포 점에서 격자로 잇는 선
    n.num = w('s07', '시냅스의 수와', 0.55);                         // 괄호 '수'
    n.str = w('s07', '세기에', 0.8);                                 // 점의 크기가 제각각 — '세기'
  }
  // ---------------- capacity ----------------
  const c = {start: sc('capacity').start, end: sc('capacity').end};
  for (const id of ['s17', 's18', 's19', 's20', 's21']) c[id] = S(id);
  {
    c.box0 = c.start; c.box1 = c.start + 0.8;
    c.boxTag = w('s17', '쥐의', 0.3);
    c.sweep0 = Math.max(c.box1, w('s17', '한 조각에서', 0.45)); c.sweep1 = Math.max(c.sweep0 + 2.0, c.s17.end - 0.1);
    c.fly0 = c.s18.start - 0.2; c.fly1 = Math.max(c.fly0 + 1.4, w('s18', '단계로', 0.4) + 0.3);
    c.levels = w('s18', '스물려섯', 0.25);                           // 큰 숫자 '26단계'
    c.bits0 = Math.max(c.fly1 + 0.3, w('s18', '시냅스', 0.6) - 0.2);  // 비트 자 표식이 2 → 26
    c.bits1 = Math.max(c.bits0 + 1.4, w('s18', '칠비트', 0.85) + 0.1);
    c.bar0 = Math.min(c.s19.start - 0.2, c.s18.end + 0.2);                                      // 저장 막대(로그 자) 나타남
    c.fill0 = Math.min(w('s19', '사람', 0.4), c.bar0 + 0.7); c.fill1 = Math.max(c.fill0 + 1.4, w('s19', '일페타바이트', 0.7) + 0.2);
    c.pbTag = c.fill1 - 0.1;
    c.phone = Math.min(c.s20.start - 0.1, c.s19.end + 0.15, c.fill1 + 0.9);                                     // 256 GB 표식
    c.grid0 = w('s20', '스마트폰', 0.4); c.grid1 = Math.max(c.grid0 + 1.8, c.s20.end + 0.2);
    c.dim = c.s21.start;
    c.mark0 = w('s21', '백조', 0.25); c.mark1 = Math.max(c.mark0 + 1.4, w('s21', '작으니', 0.55));
    c.band = w('s21', '어림일', 0.75);
  }
  const P = {o, n, c};
  CACHE.set(tl, P);
  return P;
}

// =====================================================================================================
// 그리는 부품 — 무광 가지와 세포체
// =====================================================================================================
function crSpline(P, seg = 8) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let j = 0; j < seg; j++) {
      const u = j / seg, u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3)));
    }
  }
  out.push(P.at(-1).slice());
  return out;
}
function normalsOf(pts) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    return [-dy / d, dx / d];
  });
}
const LIGHT = [-0.6, -0.8];   // 왼쪽 위에서 오는 빛(화면 좌표)
/** 굵기가 w0 → w1 로 줄어드는 띠의 다각형. side = 법선 방향으로 옮기는 정도(굵기의 비율, 빛 쪽 +). */
function taperPoly(pts, w0, w1, side = 0) {
  const N = normalsOf(pts), L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const w = lerp(w0, w1, i / (n - 1)), nx = N[i][0], ny = N[i][1];
    const off = side * w * (nx * LIGHT[0] + ny * LIGHT[1]);
    const cx = pts[i][0] + nx * off, cy = pts[i][1] + ny * off;
    L.push([cx + nx * w / 2, cy + ny * w / 2]); R.push([cx - nx * w / 2, cy - ny * w / 2]);
  }
  return L.concat(R.reverse());
}
/** 무광 가지: 그늘(아래 오른쪽) → 몸 → 빛 받는 쪽의 밝은 띠. 끝은 둥글게. */
function branch(c, pts, w0, w1, col, hi, lo, a = 1) {
  if (a <= 0.01) return;
  withAlpha(c, a, () => {
    poly(c, taperPoly(pts, w0, w1).map(([x, y]) => [x + 1.6, y + 2.4]), rgba(lo, 0.9));
    poly(c, taperPoly(pts, w0, w1), col);
    const e = pts.at(-1); circle(c, e[0], e[1], w1 / 2, col);
    if (w0 > 5) poly(c, taperPoly(pts, w0 * 0.38, w1 * 0.3, 0.3), rgba(hi, 0.55));
  });
}
/** 무광 세포체: 울퉁불퉁한 둥근 덩어리, 왼쪽 위가 밝은 두 톤. */
function soma(c, x, y, r, col, hi, lo, seed = 1, a = 1) {
  if (a <= 0.01 || r <= 0.5) return;
  const pts = [], ph = seed * 1.7;
  for (let i = 0; i < 48; i++) {
    const th = i / 48 * TAU, rr = r * (1 + 0.07 * Math.sin(3 * th + ph) + 0.045 * Math.sin(5 * th + ph * 2.3));
    pts.push([x + Math.cos(th) * rr, y + Math.sin(th) * rr * 0.94]);
  }
  withAlpha(c, a, () => {
    poly(c, pts.map(([px, py]) => [px + 2.5, py + 3.5]), rgba(lo, 0.85));
    const g = c.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r * 1.08);
    g.addColorStop(0, hi); g.addColorStop(0.55, col); g.addColorStop(1, lo);
    poly(c, pts, g);
  });
}
/** 경로의 길이와 그 위의 한 점. */
function pathLen(pts) { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return d; }
function along(pts, u) {
  const L = pathLen(pts) * clamp(u); let d = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d + l >= L) { const q = l ? (L - d) / l : 0; return [lerp(pts[i - 1][0], pts[i][0], q), lerp(pts[i - 1][1], pts[i][1], q)]; }
    d += l;
  }
  return pts.at(-1);
}
/** 빛나는 점(신호): 색 + 밝은 심. 후광은 그리지 않는다. */
function signalDot(stage, x, y, r, col, gain = 1, a = 1) {
  if (a <= 0.01) return;
  lit(stage, cc => { cc.save(); cc.globalAlpha *= a; circle(cc, x, y, r, col); circle(cc, x, y, r * 0.5, CORE(col)); cc.restore(); }, {gain});
}
/** 나무 모양 가지(시드 고정). out = [{pts, w0, w1, depth}] */
function grow(rnd, x, y, ang, len, w, depth, maxD, out, o = {}) {
  const pts = [[x, y]], n = 4; let a = ang, px = x, py = y;
  for (let i = 1; i <= n; i++) { a += (rnd() - 0.5) * (o.wiggle ?? 0.45); px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; pts.push([px, py]); }
  const sp = crSpline(pts, 5), w1 = Math.max(o.minW ?? 3, w * 0.58);
  out.push({pts: sp, w0: w, w1, depth});
  if (depth < maxD) {
    const k = depth === 0 ? 2 : (rnd() < 0.7 ? 2 : 1);
    for (let j = 0; j < k; j++) {
      const da = (k === 1 ? (rnd() - 0.5) * 0.6 : (j ? 1 : -1) * (0.32 + rnd() * 0.3));
      grow(rnd, px, py, a + da, len * (0.62 + rnd() * 0.12), w1, depth + 1, maxD, out, o);
    }
  }
  return out;
}

// =====================================================================================================
// origin — 이름의 기원과 틈의 크기
// =====================================================================================================
const O = (() => {
  const PRE = [250, 440], POST = [790, 985];
  const axon = crSpline([[292, 478], [360, 540], [440, 596], [505, 640], [560, 688]], 8);
  const A = axon.at(-1);
  // 축삭 끝의 가지와 끝(부톤): 네 곳에서 받는 세포의 가지와 만난다. J1 이 주인공(추적 고리).
  const J = [[652, 676], [614, 768], [536, 790], [388, 786]];
  const D = [[0.42, 0.91], [0.5, 0.87], [0.18, 0.98], [0.3, 0.95]];   // 끝 → 받는 쪽 가지 끝의 방향
  const term = [
    crSpline([A, [605, 676], J[0]], 6),
    crSpline([A, [596, 724], J[1]], 6),
    crSpline([A, [548, 742], J[2]], 6),
    crSpline([axon[16], [420, 660], [398, 730], J[3]], 6),
  ];
  const BR = 12, GAP = 8;
  const tips = J.map((j, i) => [j[0] + D[i][0] * (BR + GAP), j[1] + D[i][1] * (BR + GAP)]);
  // 받는 세포의 가지: 세포체에서 각 끝 아래(가지 끝)로
  const postD = [
    crSpline([[770, 920], [720, 830], [690, 760], tips[0]], 7),
    crSpline([[752, 930], [690, 880], [650, 820], tips[1]], 7),
    crSpline([[728, 950], [640, 900], [580, 850], tips[2]], 7),
    crSpline([[724, 975], [600, 965], [470, 900], [410, 850], tips[3]], 7),
  ];
  const r1 = rng(11), r2 = rng(23), preT = [], postT = [];
  for (const [ang, len] of [[-150, 92], [-110, 72], [-68, 70], [172, 100], [130, 88]]) {
    const a = ang * Math.PI / 180; grow(r1, PRE[0] + Math.cos(a) * 52, PRE[1] + Math.sin(a) * 50, a, len, 15, 0, 2, preT, {minW: 3});
  }
  for (const [ang, len] of [[-10, 95], [28, 105], [68, 66], [-48, 85]]) {
    const a = ang * Math.PI / 180; grow(r2, POST[0] + Math.cos(a) * 60, POST[1] + Math.sin(a) * 58, a, len, 17, 0, 2, postT, {minW: 4});
  }
  const sigPre = crSpline([[PRE[0], PRE[1]], ...axon.filter((_, i) => i % 4 === 0), A, [596, 724], J[1]], 4);
  const sigPost = postD[1].slice().reverse().concat([[POST[0], POST[1]]]);
  // 전체를 아래로 DY 만큼(머리글 아래 280~1240 안에 들게)
  const DY = 40, sh = p => [p[0], p[1] + DY], shA = a => a.map(sh), shT = T => T.map(b => ({...b, pts: shA(b.pts)}));
  return {PRE: sh(PRE), POST: sh(POST), axon: shA(axon), A: sh(A), J: shA(J), D, term: term.map(shA), BR, GAP, tips: shA(tips), postD: postD.map(shA),
    preT: shT(preT), postT: shT(postT), sigPre: shA(sigPre), sigPost: shA(sigPost), hero: 1};
})();

// 흑백 단면(임시 판): 3D 의 em() 이 없을 때. 단위 nm, (cx, cy) = 틈의 가운데, P = px/nm.
const EMV = (() => {
  const r = rng(5), ves = [];
  let tries = 0;
  while (ves.length < 70 && tries++ < 4000) {
    const x = (r() - 0.5) * 760, y = 40 + Math.pow(r(), 1.6) * 520;
    if (Math.abs(x) > 390 - y * 0.15) continue;
    if (ves.some(v => Math.hypot(v[0] - x, v[1] - y) < 44)) continue;
    ves.push([x, y, 0.85 + r() * 0.3]);
  }
  return {ves};
})();
function emFallback(stage, cx, cy, P) {
  const c = stage.ctx, Y = yn => cy - yn * P, X = xn => cx + xn * P;
  c.save();
  c.fillStyle = '#2B2B2C'; c.fillRect(0, 0, 1080, 1920);
  // 보내는 쪽 끝: 바닥이 평평한 둥근 덩어리(y > +10 nm)
  c.beginPath(); c.moveTo(X(-420), Y(10)); c.lineTo(X(420), Y(10));
  for (let i = 0; i <= 60; i++) { const th = i / 60 * Math.PI; c.lineTo(X(Math.cos(th) * 420), Y(10 + Math.sin(th) * 520)); }
  c.closePath(); c.fillStyle = '#5E5C5A'; c.fill(); c.lineWidth = 6 * P; c.strokeStyle = '#3B3A39'; c.stroke();
  // 주머니
  for (const [x, y, s] of EMV.ves) { circle(c, X(x), Y(y), 20 * s * P, '#3E3D3C'); circle(c, X(x), Y(y), 14.5 * s * P, '#8A8784'); }
  // 받는 쪽 돌기 머리(y < −10 nm)
  c.beginPath(); c.moveTo(X(-300), Y(-10)); c.lineTo(X(300), Y(-10));
  for (let i = 0; i <= 60; i++) { const th = i / 60 * Math.PI; c.lineTo(X(Math.cos(th) * 300), Y(-10 - Math.sin(th) * 330)); }
  c.closePath(); c.fillStyle = '#626466'; c.fill(); c.strokeStyle = '#3C3D3E'; c.stroke();
  rect(c, X(-170), Y(-10), 340 * P, 26 * P, 6 * P, '#3A3B3C');   // 받는 막 밑의 짙은 띠
  c.restore();
}

let S3P;
async function s3() { if (S3P === undefined) S3P = import('./scenes3d.mjs').catch(() => null); return S3P; }

/** 흑백 단면을 그린다(3D 가 있으면 em, 없으면 임시 판). 돌려주는 값: {cleft:[x,y], pxPerNm}. */
async function emSection(stage, t, k, drift = 0) {
  const S3 = await s3(), scale = 0.9 * Math.pow(2.6 / 0.9, k) * (1 + 0.05 * drift);   // 줌이 끝난 뒤에도 아주 천천히 다가감(멈춘 화면 없이)
  if (S3 && typeof S3.em === 'function') {
    const r = await S3.em(stage, t, k, {scale});
    if (r && r.anchors && r.anchors.cleft && r.pxPerNm) return {cleft: r.anchors.cleft.slice(0, 2), gapTop: r.anchors.gapTop?.slice(0, 2), gapBot: r.anchors.gapBot?.slice(0, 2), pxPerNm: r.pxPerNm, real: true};
    return {cleft: [540, 864], pxPerNm: scale, real: true};
  }
  const P = scale;
  emFallback(stage, 540, 864, P);
  return {cleft: [540, 864], pxPerNm: P, real: false};
}

function originCells(stage, t, T) {
  const c = stage.ctx;
  const sepQ = T.sep.map(s => smooth((t - s) / T.sepDur));
  const colQ = smooth(sepQ.reduce((a, b) => a + b, 0) / 4 * 1.05);
  const preC = mix(PAL.grey, PAL.pre, colQ), preH = mix('#8D8A85', PAL.preHi, colQ), preL = mix('#4B4946', PAL.preLo, colQ);
  const postC = mix(PAL.grey, PAL.post, colQ), postH = mix('#8D8A85', PAL.postHi, colQ), postL = mix('#4B4946', PAL.postLo, colQ);
  // 받는 세포(뒤)
  for (const b of O.postT) branch(c, b.pts, b.w0, b.w1, postC, postH, postL);
  O.postD.forEach(p => branch(c, p, 16, 6, postC, postH, postL));
  soma(c, O.POST[0], O.POST[1], 68, postC, postH, postL, 2);
  // 보내는 세포
  for (const b of O.preT) branch(c, b.pts, b.w0, b.w1, preC, preH, preL);
  branch(c, O.axon, 11, 8, preC, preH, preL);
  O.term.forEach(p => branch(c, p, 7, 5.5, preC, preH, preL));
  O.J.forEach(j => soma(c, j[0], j[1], O.BR, preC, preH, preL, 7));
  soma(c, O.PRE[0], O.PRE[1], 60, preC, preH, preL, 1);
  // 옛 믿음: 맞닿은 곳이 회색 다리로 붙어 있다 → 떨어지며 틈이 생긴다
  O.J.forEach((j, i) => {
    const q = sepQ[i]; if (q >= 1) return;
    const tp = O.tips[i], d = O.D[i], w = 15 * (1 - q), nx = -d[1], ny = d[0];
    const a0 = [j[0] + d[0] * O.BR * 0.4, j[1] + d[1] * O.BR * 0.4], a1 = [tp[0] - d[0] * 2, tp[1] - d[1] * 2];
    const mid = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2], pinch = 1 - 0.85 * q;
    poly(c, [[a0[0] + nx * w / 2, a0[1] + ny * w / 2], [mid[0] + nx * w / 2 * pinch, mid[1] + ny * w / 2 * pinch], [a1[0] + nx * w / 2, a1[1] + ny * w / 2],
      [a1[0] - nx * w / 2, a1[1] - ny * w / 2], [mid[0] - nx * w / 2 * pinch, mid[1] - ny * w / 2 * pinch], [a0[0] - nx * w / 2, a0[1] - ny * w / 2]], mix(PAL.grey, '#55534F', q));
  });
  return {sepQ, colQ};
}

async function origin(stage, t, p, ctx) {
  const T = sched(ctx.tl).o, c = stage.ctx;
  const k = T.zoom0 < T.zoom1 ? easeInOut((t - T.zoom0) / (T.zoom1 - T.zoom0)) : 0;
  const portal = smooth((k - 0.12) / 0.7);                 // 단면이 고리 속에서 떠올라 화면을 채우는 정도
  const C = [540, 864];
  const J = O.J[O.hero], tp = O.tips[O.hero];
  const ringC = [(J[0] + tp[0]) / 2, (J[1] + tp[1]) / 2];
  const near = smooth((t - T.near0) / Math.max(0.5, T.zoom0 - T.near0));
  const z2 = Math.pow(4000, k * 0.22) * (1 + 0.25 * near);                      // 그림의 확대(고리 속으로 — 단면으로 넘겨주기 전까지)
  const fq = Math.max(smooth(k / 0.6), 0.25 * near);
  const focus = [lerp(ringC[0], C[0], fq), lerp(ringC[1], C[1], fq)];
  const picA = fadeIn(t, T.start - 0.05, 0.3) * (1 - smooth((portal - 0.55) / 0.4));
  // ---- 2D 세포 그림 ----
  let sepQ = [0, 0, 0, 0];
  if (picA > 0.01) {
    c.save(); c.globalAlpha *= picA;
    c.translate(focus[0], focus[1]); c.scale(z2, z2); c.translate(-ringC[0], -ringC[1]);
    const rv = easeInOut((t - T.reveal0) / (T.reveal1 - T.reveal0));
    if (rv < 1) { const R = lerp(60, 760, rv); c.beginPath(); c.arc(O.PRE[0], O.PRE[1], R, 0, TAU); c.moveTo(O.POST[0] + R, O.POST[1]); c.arc(O.POST[0], O.POST[1], R, 0, TAU); c.clip(); }
    ({sepQ} = originCells(stage, t, T));
    // 신호: 축삭을 따라 내려와 → 틈을 건너고 → 받는 세포의 가지를 따라
    const u1 = (t - T.sigStart) / (T.sigArrive - T.sigStart);
    if (u1 > 0 && u1 < 1.05) { const h = along(O.sigPre, easeInOut(u1)); signalDot(stage, h[0], h[1], 8, PAL.warm, 0.9, fadeOut(t, T.sigArrive + 0.05, 0.2)); }
    const uc = (t - T.cross) / (T.sigPost - T.cross);
    if (uc > 0 && uc < 1) {
      for (let i = 0; i < 5; i++) {
        const v = clamp(uc * 1.3 - i * 0.07), d = O.D[O.hero], spread = (i - 2) * 3.2;
        const x = J[0] + d[0] * (O.BR + v * O.GAP) - d[1] * spread, y = J[1] + d[1] * (O.BR + v * O.GAP) + d[0] * spread;
        signalDot(stage, x, y, 2.6, PAL.nt, 0.8, 1 - smooth((uc - 0.75) / 0.25));
      }
    }
    const u2 = (t - T.sigPost) / (T.sigEnd - T.sigPost);
    if (u2 > 0 && u2 < 1.05) { const h = along(O.sigPost, easeOut(u2)); signalDot(stage, h[0], h[1], 8, PAL.warm, 0.9, fadeOut(t, T.sigEnd - 0.1, 0.3)); }
    c.restore();
    // 추적 고리(난색 얇은 고리 — 빛나지 않음). 줌 동안은 단면으로 들어가는 문이 된다.
    const ra = fadeIn(t, T.ring, 0.35) * picA;
    if (ra > 0.01) {
      const R = (24 + 12 * smooth((t - T.ring) / 0.35)) * z2;
      withAlpha(c, ra, () => ring(c, focus[0], focus[1], R, PAL.warmHi, 3));
    }
  }
  // ---- 흑백 단면: 고리 속에서 떠올라 화면을 채운다 ----
  let em = null;
  if (portal > 0.001) {
    const R0 = 36 * z2, R = lerp(R0, 1250, Math.pow(portal, 1.6));
    c.save(); c.beginPath(); c.arc(focus[0], focus[1], R, 0, TAU); c.clip();
    em = await emSection(stage, t, k, Math.max(0, t - T.zoom1));
    c.restore();
    if (portal < 0.98) withAlpha(c, 1 - portal, () => ring(c, focus[0], focus[1], R, PAL.warmHi, 3));
  }
  // ---- 글자 ----
  // s02: 옛 생각(하나로 이어진 그물) → 카할 1888
  const old = win(t, T.start + 0.1, T.sep[0] + 0.2, 0.4);
  note(stage, '옛 생각: 세포들이 한 그물로 이어져 있다', 540, 1130, {alpha: old, color: PAL.ink});
  const cajal = win(t, T.sep[1], T.s03.start + 0.2, 0.4);
  if (cajal > 0.01) tag(stage, '카할 · 1888', O.J[3][0], O.J[3][1] + 14, 250, 1010, {alpha: cajal, sub: '세포는 하나하나 떨어져 있다', align: 'center'});
  // s03: 시냅스 · 1897 셰링턴
  const nameA = fadeIn(t, T.name, 0.35) * fadeOut(t, T.rulerIn, 0.4);
  if (nameA > 0.01) tag(stage, '시냅스', ringC[0] + 30, ringC[1] - 14, 800, 600, {alpha: nameA, sub: '1897 · 셰링턴', color: PAL.warmHi});
  // s04: syn + haptein → synapse (좌우에서 다가와 맞물림)
  const wa = fadeIn(t, T.wordIn, 0.35) * fadeOut(t, T.rulerIn, 0.35);
  if (wa > 0.01) {
    const mv = easeInOut((t - T.wordIn) / (T.wordMeet - T.wordIn)), mg = smooth((t - T.wordMerge) / 0.45);
    const y1 = 1112, y2 = 1166;
    const sx = lerp(170, 400, mv), hx = lerp(910, 625, mv);
    withAlpha(c, wa * (1 - mg), () => {
      uText(stage, 'syn', sx, y1, {role: 'display', weight: 700, size: 46, color: PAL.warmHi, align: 'center', ...so});
      uText(stage, '함께', sx, y2, {size: 30, weight: 500, color: PAL.ink, align: 'center', ...so});
      uText(stage, 'haptein', hx, y1, {role: 'display', weight: 700, size: 46, color: PAL.coolHi, align: 'center', ...so});
      uText(stage, '붙잡다', hx, y2, {size: 30, weight: 500, color: PAL.ink, align: 'center', ...so});
      if (mv > 0.6) withAlpha(c, smooth((mv - 0.6) / 0.4), () => uText(stage, '+', (sx + hx) / 2 - 8, y1, {role: 'display', weight: 700, size: 40, color: PAL.muted, align: 'center'}));
    });
    withAlpha(c, wa * mg, () => {
      uText(stage, 'synapse', 540, y1 - 4 * (1 - mg), {role: 'display', weight: 700, size: 54, color: PAL.warmHi, align: 'center', ...so});
      uText(stage, '함께 붙잡다', 540, y2 + 4, {size: 30, weight: 500, color: PAL.ink, align: 'center', ...so});
    });
  }
  // s05: 줌 자(×1 → ×4,000) → 틈 위에 20 nm 자
  const ra2 = fadeIn(t, T.rulerIn, 0.4);
  if (ra2 > 0.01) zoomRuler(stage, t, k, T, ra2, em);
  // 전자현미경 이름표
  const emA = fadeIn(t, Math.max(T.emNote, T.land1 - 0.2), 0.4) * (em ? 1 : 0);
  if (emA > 0.01) {
    label(stage, '전자현미경으로 본 단면', 540, 1160, {alpha: emA});
    note(stage, '1950년대부터', 540, 1204, {alpha: emA});
  }
}

/** 줌 자: 고정된 길이(720 px)의 자가 나타내는 길이 = 80,000 nm / 배율. 끝나면 틈 위로 내려앉아 20 nm 자가 된다. */
const RUL = {x0: 180, x1: 900, y: 1176};
function fmtLen(nm) {
  if (nm >= 50000) return `${(nm / 1e6).toFixed(2)} mm`;
  if (nm >= 1000) return `${nm >= 10000 ? Math.round(nm / 1000) : (nm / 1000).toFixed(1)} µm`;
  return `${Math.round(nm)} nm`;
}
function zoomRuler(stage, t, k, T, a, em) {
  const c = stage.ctx, m = Math.pow(4000, k), span = 80000 / m;
  const land = smooth((t - T.land0) / (T.land1 - T.land0));
  // 내려앉을 곳: 단면의 틈(두 막의 바깥면 사이), 가로 자리 x = 틈 가운데 − 250 px
  const P = em?.pxPerNm || 2.6, cl = em?.cleft || [540, 864];
  // 3D 의 gapTop/gapBot(x −150 nm 에서 두 막의 바깥면)이 있으면 그 자리, 없으면 틈 가운데 − 250 px
  const bx = em?.gapTop ? em.gapTop[0] : cl[0] - 250, bTop = em?.gapTop ? em.gapTop[1] : cl[1] - 10 * P, bBot = em?.gapBot ? em.gapBot[1] : cl[1] + 10 * P;
  const A = [lerp(RUL.x0, bx, land), lerp(RUL.y, bTop, land)], B = [lerp(RUL.x1, bx, land), lerp(RUL.y, bBot, land)];
  withAlpha(c, a, () => {
    unlitRect(stage, RUL.x0 - 30, RUL.y - 86, RUL.x1 - RUL.x0 + 60, 150, 1 - land);
    if (land < 1) withAlpha(c, 1 - smooth(land / 0.3), () => rect(c, RUL.x0 - 34, RUL.y - 88, RUL.x1 - RUL.x0 + 68, 150, 14, rgba('#121214', 0.86), rgba(PAL.border, 0.9), 2));
    // 눈금(배율에 따라 벌어지며 새 눈금이 생김)
    const ta = 1 - smooth(land / 0.4);
    if (ta > 0.01) withAlpha(c, ta, () => {
      const f = Math.log10(span), u = Math.pow(10, Math.floor(f)), Lpx = RUL.x1 - RUL.x0;
      const maj = Lpx * u / span, mnr = maj / 10, mA = clamp((mnr - 7) / 26);
      for (let i = 1; i * maj < Lpx - 0.5; i++) line(c, [[RUL.x0 + i * maj, RUL.y], [RUL.x0 + i * maj, RUL.y - 20]], rgba(PAL.ink, 0.85), 2.5);
      if (mA > 0.01) for (let i = 1; i * mnr < Lpx - 0.5; i++) if (i % 10) line(c, [[RUL.x0 + i * mnr, RUL.y], [RUL.x0 + i * mnr, RUL.y - 10]], rgba(PAL.ink, 0.6 * mA), 1.6);
      uText(stage, `×${Math.round(m).toLocaleString('en-US')}`, RUL.x0, RUL.y - 52, {role: 'display', weight: 700, size: 36, color: PAL.warmHi, align: 'left', ...so});
      uText(stage, '배율', RUL.x0 + stage.measure(`×${Math.round(m).toLocaleString('en-US')}`, {role: 'display', weight: 700, size: 36}) + 16, RUL.y - 50, {size: 26, weight: 500, color: PAL.muted, align: 'left', ...so});
      uText(stage, `자 전체 ${fmtLen(span)}`, RUL.x1, RUL.y - 52, {size: 30, weight: 700, color: PAL.ink, align: 'right', ...so});
      const hair = 1 - smooth((k - 0.02) / 0.06);
      if (hair > 0.01) uText(stage, '머리카락 한 가닥의 굵기', (RUL.x0 + RUL.x1) / 2, RUL.y + 36, {size: 26, weight: 500, color: PAL.muted, align: 'center', alpha: hair, ...so});
      const gap = smooth((k - 0.95) / 0.05);
      if (gap > 0.01) uText(stage, '틈의 너비', (RUL.x0 + RUL.x1) / 2, RUL.y + 36, {size: 26, weight: 500, color: PAL.muted, align: 'center', alpha: gap, ...so});
    });
    // 자의 몸(양 끝 꺾쇠) — 내려앉으면 세로 꺾쇠
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L, h = lerp(14, -26, land);
    if (land > 0.3) withAlpha(c, smooth((land - 0.3) / 0.7) * 0.7, () => {   // 두 막의 바깥면을 따라 가는 점선(틈의 위아래 경계)
      line(c, [[A[0], A[1]], [A[0] + 300, A[1]]], PAL.warmHi, 2, {dash: [6, 6]}); line(c, [[B[0], B[1]], [B[0] + 300, B[1]]], PAL.warmHi, 2, {dash: [6, 6]});
    });
    line(c, [[A[0] + nx * h, A[1] + ny * h], A, B, [B[0] + nx * h, B[1] + ny * h]], mix(PAL.ink, PAL.warmHi, land), lerp(3.5, 4.5, land));
    if (land > 0.01) {
      // 틈 위의 20 nm: 큰 숫자
      const na = smooth((land - 0.5) / 0.5), my = (bTop + bBot) / 2, ny0 = my + 150;
      withAlpha(c, na, () => line(c, [[bx + 10, my], [bx + 60, ny0 - 40]], rgba(PAL.ink, 0.8), 2));
      bigNumber(stage, '20 nm', bx + 20, ny0, {alpha: na, align: 'left', size: 76});
    }
  });
  // 자 끝점(계기의 끝점) — 배율이 오르는 동안만 빛남
  const lv = win(t, T.zoom0, T.zoom1, 0.3) * (1 - land);
  if (lv > 0.01) signalDot(stage, B[0], B[1], 6, PAL.warm, 0.7, lv * a);
}

// =====================================================================================================
// count — 세포 하나에 수천, 뇌 전체 100조
// =====================================================================================================
const N = (() => {
  const SOMA = [540, 820], rnd = rng(31), tree = [];
  const prim = [[-100, 300], [-62, 300], [-140, 250], [-20, 270], [20, 250], [62, 290], [100, 270], [140, 280], [172, 250], [205, 260], [-178, 250], [-215, 240]];
  for (const [deg, len] of prim) {
    const a = deg * Math.PI / 180;
    grow(rnd, SOMA[0] + Math.cos(a) * 66, SOMA[1] + Math.sin(a) * 62, a, len * (Math.sin(a) < -0.5 ? 0.5 : 0.66), 24, 0, 2, tree, {minW: 4, wiggle: 0.4});
  }
  // 가지 위의 시냅스 점 240개(가지 길이에 비례해 뽑음), 켜지는 순서는 섞는다
  const segs = tree.map(b => ({b, L: pathLen(b.pts)})), tot = segs.reduce((s, x) => s + x.L, 0), r2 = rng(77), dots = [];
  while (dots.length < 240) {
    let v = r2() * tot, s = segs[0]; for (const x of segs) { if (v < x.L) { s = x; break; } v -= x.L; }
    const u = 0.08 + r2() * 0.9, p = along(s.b.pts, u), i = Math.min(s.b.pts.length - 1, Math.round(u * (s.b.pts.length - 1)));
    const nr = normalsOf(s.b.pts)[i], side = r2() < 0.5 ? -1 : 1, w = lerp(s.b.w0, s.b.w1, u);
    const x = p[0] + nr[0] * side * (w / 2 + 5), y = p[1] + nr[1] * side * (w / 2 + 5);
    if (y < 470 || y > 1170 || x < 70 || x > 1010) continue;
    dots.push({x, y, o: r2()});
  }
  const order = dots.map((d, i) => i).sort((a, b) => dots[a].o - dots[b].o);
  const rank = new Array(dots.length); order.forEach((di, r) => { rank[di] = r; });
  // 격자 34 × 34 = 1,156(100조 ÷ 860억 ≈ 1,160)
  const G = 34, gx0 = 292, gy0 = 470, pitch = 19, cell = [160, gy0 + pitch * (G - 1) / 2];
  const gr = rng(91), grid = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = gx0 + i * pitch, y = gy0 + j * pitch;
    const ord = (x - cell[0]) / (pitch * G) + Math.abs(y - cell[1]) / (pitch * G) * 0.6 + gr() * 0.06;
    const s = Math.exp((gr() + gr() + gr() - 1.5) * 0.9);   // 세기(점의 크기) — 대부분 작고 몇은 큼
    grid.push({x, y, ord, s: clamp(s, 0.45, 1.85), ph: gr() * TAU, live: gr() < 0.12});
  }
  const go = grid.map((g, i) => i).sort((a, b) => grid[a].ord - grid[b].ord), grank = new Array(grid.length); go.forEach((gi, r) => { grank[gi] = r; });
  // '세기' 이름표가 가리킬 큰 점·작은 점(아래쪽 줄에서)
  let big = -1, small = -1;
  for (let i = 0; i < grid.length; i++) { const g = grid[i]; if (g.y < gy0 + pitch * 28 || g.x < gx0 + pitch * 14 || g.x > gx0 + pitch * 26) continue; if (big < 0 || g.s > grid[big].s) big = i; if (small < 0 || g.s < grid[small].s) small = i; }
  return {SOMA, tree, dots, rank, G, gx0, gy0, pitch, cell, grid, grank, big, small};
})();

function count(stage, t, p, ctx) {
  const T = sched(ctx.tl).n, c = stage.ctx;
  const enter = fadeIn(t, T.start - 0.05, 0.6);
  const out = easeInOut((t - T.out0) / (T.out1 - T.out0));
  const nLit = Math.floor(240 * clamp((t - T.dots0) / (T.dots1 - T.dots0)));
  // ---- 받는 세포 하나(물러나며 점 하나가 됨) ----
  const sc = lerp(1, 0.09, out), cx = lerp(N.SOMA[0], N.cell[0], out), cy = lerp(N.SOMA[1], N.cell[1], out);
  const treeA = enter * (1 - smooth((out - 0.15) / 0.55));
  if (treeA > 0.01) {
    c.save(); c.translate(cx, cy); c.scale(sc, sc); c.translate(-N.SOMA[0], -N.SOMA[1]);
    withAlpha(c, treeA, () => {
      for (const b of N.tree) branch(c, b.pts, b.w0, b.w1, PAL.post, PAL.postHi, PAL.postLo);
      for (let i = 0; i < N.dots.length; i++) { const d = N.dots[i]; circle(c, d.x, d.y, 4.2, PAL.postHi); }
    });
    // 켜진 시냅스 점(lit) — 계수기의 수와 같은 값
    if (nLit > 0) lit(stage, cc => {
      cc.save(); cc.globalAlpha *= treeA;
      for (let i = 0; i < N.dots.length; i++) if (N.rank[i] < nLit) { const d = N.dots[i]; circle(cc, d.x, d.y, 5.2, PAL.nt); circle(cc, d.x, d.y, 2.4, CORE(PAL.nt)); }
      cc.restore();
    }, {gain: 0.55});
    c.restore();
  }
  // 세포체(점이 될 때까지 남는다)
  const dimQ = smooth((t - T.dim) / 0.6);
  const cellCol = mix(PAL.post, PAL.grey, dimQ * 0.85), cellHi = mix(PAL.postHi, '#8D8A85', dimQ * 0.85), cellLo = mix(PAL.postLo, '#4B4946', dimQ * 0.85);
  soma(c, cx, cy, Math.max(78 * sc, lerp(78, 26, out)), cellCol, cellHi, cellLo, 4, enter);
  // ---- 계수기(이 세포의 시냅스) ----
  const cntA = enter * (1 - smooth((t - T.out0) / 0.4));
  if (cntA > 0.01) {
    const v = 7000 * nLit / 240, full = nLit >= 240;
    label(stage, '이 세포의 시냅스 · 평균 수천 개', 540, 318, {alpha: cntA, size: 30});
    bigNumber(stage, full ? '약 7,000' : (Math.round(v / 10) * 10).toLocaleString('en-US'), 540, 392, {alpha: cntA, size: 72, color: PAL.warmHi});
    note(stage, '신피질 세포 평균', 540, 446, {alpha: cntA * smooth((t - T.dots1) / 0.3)});
  }
  // ---- 격자: 세포 하나 : 시냅스 약 1,160개 ----
  const gq = (t - T.grid0) / (T.grid1 - T.grid0), nG = Math.floor(N.grid.length * clamp(gq));
  const strQ = smooth((t - T.str) / 0.9);
  if (nG > 0) {
    const g0 = rgba('#D9935C', 1);
    for (let i = 0; i < N.grid.length; i++) {
      const g = N.grid[i], r = N.grank[i];
      if (r >= nG) continue;
      const pop = clamp((nG - r) / 40);
      let s = lerp(1, g.s, strQ);
      if (g.live && strQ >= 1) s *= 1 + 0.22 * Math.sin((t - T.str) * 1.1 + g.ph);   // 세기는 계속 바뀐다
      const rr = 5.4 * s * (0.4 + 0.6 * pop);
      circle(c, g.x + 0.9, g.y + 1.3, rr, rgba('#3A2618', 0.8));
      circle(c, g.x, g.y, rr, g0);
      if (rr > 4) circle(c, g.x - rr * 0.3, g.y - rr * 0.3, rr * 0.42, rgba('#F2C49A', 0.55));
    }
    // 채워지는 앞줄만 빛남(지금 더해지는 시냅스)
    if (gq > 0 && gq < 1) lit(stage, cc => {
      for (let i = 0; i < N.grid.length; i++) { const r = N.grank[i]; if (r < nG && r >= nG - 30) { const g = N.grid[i]; circle(cc, g.x, g.y, 4.2, PAL.nt); circle(cc, g.x, g.y, 2, CORE(PAL.nt)); } }
    }, {gain: 0.6});
  }
  // 큰 숫자: 신경세포 860억 → 시냅스 100조+
  const bnA = fadeOut(t, T.s07.start - 0.2, 0.4);
  const b1 = T.grid0 - T.brain > 1.4 ? fadeIn(t, T.brain + 0.2, 0.4) * fadeOut(t, T.grid0, 0.3) : 0, b2 = fadeIn(t, T.grid0 + 0.3, 0.4);
  if (b1 > 0.01) bigNumber(stage, '신경세포 860억', 540, 362, {alpha: b1 * bnA, size: 68, color: PAL.coolHi});
  if (b2 > 0.01) bigNumber(stage, '시냅스 100조+', 540, 362, {alpha: b2 * bnA, size: 68, sub: '100조 ÷ 860억 ≈ 1,160'});
  const la = fadeIn(t, T.out1 - 0.2, 0.4);
  label(stage, '세포 1개', N.cell[0], N.cell[1] + 58, {alpha: la * lerp(1, 0.55, dimQ), size: 28});
  note(stage, '뇌 전체 860억 개', N.cell[0], N.cell[1] + 96, {alpha: la * lerp(1, 0.55, dimQ), size: 24});
  label(stage, '시냅스 약 1,160개', 540 + 66, 1150, {alpha: fadeIn(t, T.grid1 - 0.4, 0.4) * fadeOut(t, T.num - 0.3, 0.4), size: 30, color: PAL.warmHi});
  // s07: 세포를 '잇는' 시냅스 — 세포 점에서 격자로 가는 가는 선이 차례로 뻗는다
  const lk = (t - T.link) / 0.8;
  if (lk > 0) withAlpha(c, 0.55 * (1 - smooth((t - T.str - 1.2) / 0.8)), () => {
    for (let j = 0; j < 9; j++) {
      const q = clamp(lk * 1.6 - j * 0.08); if (q <= 0) continue;
      const gy = N.gy0 + N.pitch * (2 + j * 3.75), ex = lerp(N.cell[0] + 26, N.gx0 - 10, q), ey = lerp(N.cell[1], gy, q);
      line(c, [[N.cell[0] + 26, N.cell[1]], [ex, ey]], PAL.warmHi, 1.6);
    }
  });
  // s07: 괄호 '수' + '세기'
  const nA = fadeIn(t, T.num, 0.4);
  if (nA > 0.01) withAlpha(c, nA, () => {
    const x0 = N.gx0 - 8, x1 = N.gx0 + N.pitch * (N.G - 1) + 8, y = N.gy0 - 24;
    line(c, [[x0, y + 10], [x0, y], [x1, y], [x1, y + 10]], PAL.ink, 3);
    line(c, [[(x0 + x1) / 2, y], [(x0 + x1) / 2, y - 10]], PAL.ink, 3);
    uText(stage, '수', (x0 + x1) / 2, y - 34, {role: 'display', weight: 700, size: 40, color: PAL.ink, align: 'center', ...so});
  });
  const sA = fadeIn(t, T.str + 0.4, 0.4);
  if (sA > 0.01 && N.big >= 0) {
    const gb = N.grid[N.big], gs = N.grid[N.small], lx = 640, ly = 1168;
    withAlpha(c, sA, () => {
      line(c, [[lx - 30, ly - 22], [gb.x, gb.y + 12]], rgba(PAL.ink, 0.75), 2);
      line(c, [[lx + 30, ly - 22], [gs.x, gs.y + 8]], rgba(PAL.ink, 0.75), 2);
      ring(c, gb.x, gb.y, 5.4 * gb.s + 5, PAL.ink, 2); ring(c, gs.x, gs.y, 5.4 * gs.s + 5, PAL.ink, 2);
      uText(stage, '세기', lx, ly, {role: 'display', weight: 700, size: 40, color: PAL.ink, align: 'center', ...so});
    });
  }
}

// =====================================================================================================
// capacity — 세기는 몇 단계인가, 그래서 용량은
// =====================================================================================================
const NLEV = 26, VOL = 60;
const levelD = L => 60 * Math.pow(VOL, (L - (NLEV - 1)) / (3 * (NLEV - 1)));   // 지름: 부피 60배를 등비로 26단계(가장 큰 것 54 px)
const CAP = (() => {
  // 등각 상자 6 × 6 × 5 µm, 1 µm = 46 px
  const U = 52, BX = 6, BZ = 6, BY = 5, O0 = [540, 730];
  const iso = (x, y, z) => [O0[0] + (x - z) * U * 0.866, O0[1] + (x + z) * U * 0.5 - y * U];
  const r = rng(53), blobs = [];
  const lv = []; for (let i = 0; i < NLEV; i++) lv.push(i); for (let i = 0; i < 14; i++) lv.push(Math.floor(r() * NLEV));
  for (let i = 0; i < lv.length; i++) blobs.push({x: 0.5 + r() * (BX - 1), y: 0.7 + r() * (BY - 1.4), z: 0.5 + r() * (BZ - 1), L: lv[i], rot: (r() - 0.5) * 0.6, d: r() * 0.25});
  const slot = L => [150 + (L % 13) * 60, L < 13 ? 470 : 610];
  // 같은 단계의 두 번째부터는 그 칸 뒤에 겹쳐 선다
  const seen = new Array(NLEV).fill(0); blobs.forEach(b => { b.k = seen[b.L]++; });
  return {U, BX, BZ, BY, iso, blobs, slot};
})();
/** 받는 쪽 돌기(버섯 꼴): 목 + 머리. (x, y) = 머리 가운데, d = 머리 지름. */
function spine(c, x, y, d, a = 1, rot = 0, tone = 0) {
  if (a <= 0.01 || d < 1) return;
  const r = d / 2, col = mix(PAL.post, '#7C99B8', tone), hi = mix(PAL.postHi, '#B5CBE0', tone), lo = PAL.postLo;
  withAlpha(c, a, () => {
    c.save(); c.translate(x, y); c.rotate(rot);
    const nw = Math.max(3, r * 0.42), nh = r * 0.95;
    poly(c, [[-nw / 2 + 1.5, r * 0.5 + 2], [nw / 2 + 1.5, r * 0.5 + 2], [nw * 0.75 + 1.5, r * 0.5 + nh + 2], [-nw * 0.75 + 1.5, r * 0.5 + nh + 2]], rgba(lo, 0.8));
    poly(c, [[-nw / 2, r * 0.5], [nw / 2, r * 0.5], [nw * 0.75, r * 0.5 + nh], [-nw * 0.75, r * 0.5 + nh]], col);
    c.beginPath(); c.ellipse(1.5, 2.5, r, r * 0.82, 0, 0, TAU); c.fillStyle = rgba(lo, 0.85); c.fill();
    const g = c.createRadialGradient(-r * 0.38, -r * 0.4, r * 0.05, 0, 0, r * 1.05);
    g.addColorStop(0, hi); g.addColorStop(0.55, col); g.addColorStop(1, lo);
    c.beginPath(); c.ellipse(0, 0, r, r * 0.82, 0, 0, TAU); c.fillStyle = g; c.fill();
    c.restore();
  });
}
// 저장 막대: 로그 자 10 GB … 10 PB
const BAR = {x0: 110, x1: 910, y: 610, h: 26, lo: 10, hi: 16};   // log10(바이트)
const barX = lb => lerp(BAR.x0, BAR.x1, (lb - BAR.lo) / (BAR.hi - BAR.lo));
const PB = 15, TB60 = Math.log10(4.7e14 / 8), GB256 = Math.log10(256e9);   // 60 TB ≈ 5.9 × 10^13 B

function capacity(stage, t, p, ctx) {
  const T = sched(ctx.tl).c, c = stage.ctx;
  // ---- s17: 상자와 훑는 판 ----
  const boxA = fadeIn(t, T.box0, 0.5) * (1 - smooth((t - T.fly0) / 0.9));
  const sw = clamp((t - T.sweep0) / (T.sweep1 - T.sweep0));
  const fly = (t - T.fly0) / (T.fly1 - T.fly0);
  const stageQ = smooth((t - T.bar0) / 0.7);                 // s19: 위쪽 줄은 작게 접힌다
  if (boxA > 0.01) withAlpha(c, boxA, () => {
    const {iso, BX, BY, BZ} = CAP, F = (pts, col, st) => poly(c, pts.map(q => iso(...q)), col, st, 2);
    const eg = smooth((t - T.box0) / 0.8);
    F([[0, 0, 0], [BX, 0, 0], [BX, 0, BZ], [0, 0, BZ]], rgba('#26262A', 0.9), rgba(PAL.border, eg));
    F([[0, 0, 0], [0, BY, 0], [0, BY, BZ], [0, 0, BZ]], rgba('#222226', 0.85), rgba(PAL.border, eg));
    F([[0, 0, 0], [BX, 0, 0], [BX, BY, 0], [0, BY, 0]], rgba('#29292D', 0.85), rgba(PAL.border, eg));
  });
  // 덩이: 판이 지나간 곳에서 나타나고(s17), 칸으로 줄을 선다(s18)
  const order = CAP.blobs.map((b, i) => i).sort((a, b) => (CAP.blobs[a].x + CAP.blobs[a].z) - (CAP.blobs[b].x + CAP.blobs[b].z));
  const slotScale = lerp(1, 0.55, stageQ), slotY = L => lerp(CAP.slot(L)[1], L < 13 ? 318 : 386, stageQ), slotX = L => lerp(CAP.slot(L)[0], 540 + (CAP.slot(L)[0] - 510) * 0.62, stageQ);
  const lvN = 2 + 24 * easeInOut((t - T.bits0) / (T.bits1 - T.bits0));   // 비트 자의 표식이 가리키는 단계 수(2 → 26)
  const bitsOn = t >= T.bits0 - 0.05, upA = 1 - smooth((t - T.end + 0.2) / 0.3);
  for (const i of order) {
    const b = CAP.blobs[i], seen = smooth((sw * CAP.BX - b.x + 0.3) / 0.35);
    if (seen <= 0.001) continue;
    const pBox = CAP.iso(b.x, b.y, b.z), q = easeInOut(fly * 1.25 - b.d);
    const dBox = levelD(b.L) * 0.82, dSlot = levelD(b.L) * slotScale;
    const sx = slotX(b.L) + b.k * 5, sy = slotY(b.L) - b.k * 5;
    const x = lerp(pBox[0], sx, q), y = lerp(pBox[1], sy, q) - Math.sin(Math.PI * q) * 40, d = lerp(dBox, dSlot, q);
    const fade = b.k > 0 ? 1 - smooth((q - 0.6) / 0.4) : 1, hiL = bitsOn && b.k === 0 && b.L < Math.round(lvN) ? 1 : 0;
    if (fade > 0.01) spine(c, x, y, d * (0.4 + 0.6 * seen) * (b.k > 0 ? lerp(1, 0.7, q) : 1), seen * fade, b.rot * (1 - q), hiL * 0.7);
  }
  if (boxA > 0.01) withAlpha(c, boxA, () => {
    const {iso, BX, BY, BZ} = CAP;
    // 앞쪽 모서리(덩이 위)
    const E = [[[BX, 0, 0], [BX, BY, 0]], [[0, 0, BZ], [0, BY, BZ]], [[BX, 0, BZ], [BX, BY, BZ]], [[0, BY, 0], [BX, BY, 0]], [[0, BY, 0], [0, BY, BZ]], [[BX, BY, 0], [BX, BY, BZ]], [[0, BY, BZ], [BX, BY, BZ]], [[BX, 0, 0], [BX, 0, BZ]], [[0, 0, BZ], [BX, 0, BZ]]];
    for (const [a1, a2] of E) line(c, [iso(...a1), iso(...a2)], rgba('#8E8C87', 0.75 * smooth((t - T.box0) / 0.8)), 2);
    // 훑는 판(전자현미경의 단면) — x = sw · 6 µm
    if (sw > 0 && sw < 1) {
      const xs = sw * BX;
      poly(c, [iso(xs, 0, 0), iso(xs, BY, 0), iso(xs, BY, BZ), iso(xs, 0, BZ)], rgba('#C9C3B8', 0.16), rgba('#D8D2C6', 0.8), 2.5);
    }
  });
  const tagA = fadeIn(t, T.boxTag, 0.4) * boxA;
  if (tagA > 0.01) tag(stage, '쥐의 뇌 한 조각', CAP.iso(0, CAP.BY, CAP.BZ)[0] + 10, CAP.iso(0, CAP.BY, CAP.BZ)[1] - 4, 540, 360, {alpha: tagA, sub: '6 × 6 × 5 µm · 2015', align: 'center'});
  // ---- s18: 26칸 · 26단계 · 비트 자 ----
  const rowA = fadeIn(t, T.fly0 + 0.4, 0.5) * upA;
  if (rowA > 0.01) {
    withAlpha(c, rowA, () => {
      for (let L = 0; L < NLEV; L++) {
        const x = slotX(L), y = slotY(L) + levelD(L) * slotScale * 0.5 + 30 * slotScale + 6, on = bitsOn && L < Math.round(lvN);
        line(c, [[x - 24 * slotScale, y], [x + 24 * slotScale, y]], on ? PAL.warmHi : rgba(PAL.muted, 0.6), on ? 4 : 2);
      }
    });
    label(stage, '구별되는 크기 · 26단계', 540, lerp(384, 282, stageQ), {alpha: rowA * (1 - stageQ), size: 30});
  }
  const bitA = fadeIn(t, T.bits0 - 0.5, 0.5) * (1 - smooth((t - T.bar0) / 0.6));
  const lvA = fadeIn(t, T.levels, 0.35) * fadeOut(t, T.bits0, 0.3);
  if (lvA > 0.01) bigNumber(stage, '26단계', 540, 810, {alpha: lvA, size: 84});
  if (bitA > 0.01) {
    const BR2 = {x0: 170, x1: 870, y: 960}, bx = n => lerp(BR2.x0, BR2.x1, (Math.log2(n) - 1) / 4);
    withAlpha(c, bitA, () => {
      unlitRect(stage, BR2.x0 - 60, BR2.y - 70, BR2.x1 - BR2.x0 + 120, 150, 1);
      line(c, [[BR2.x0, BR2.y], [BR2.x1, BR2.y]], PAL.ink, 3);
      for (let b = 1; b <= 5; b++) {
        const x = bx(2 ** b);
        line(c, [[x, BR2.y - 12], [x, BR2.y + 12]], PAL.ink, 3);
        uText(stage, `${2 ** b}단계`, x, BR2.y - 36, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so});
        uText(stage, `${b}비트`, x, BR2.y + 42, {size: 26, weight: 700, color: PAL.ink, align: 'center', ...so});
      }
      // 표식(2 → 26) — 칸의 불과 같은 값
      const x = bx(lvN);
      line(c, [[bx(2), BR2.y], [x, BR2.y]], PAL.warm, 6);
      poly(c, [[x, BR2.y - 16], [x - 10, BR2.y - 32], [x + 10, BR2.y - 32]], PAL.warmHi);
    });
    signalDot(stage, bx(lvN), BR2.y, 7, PAL.warm, 0.8, bitA * fadeIn(t, T.bits0 - 0.3, 0.3));
    const bits = Math.log2(lvN), done = t >= T.bits1;
    bigNumber(stage, `${done ? '약 ' : ''}${bits.toFixed(1)}비트`, 540, 810, {alpha: bitA * fadeIn(t, T.bits0 - 0.2, 0.35), size: 84});
  }
  // ---- s19~s21: 저장 막대(로그 자) ----
  const barA = fadeIn(t, T.bar0, 0.5);
  if (barA > 0.01) {
    note(stage, '시냅스 하나 · 약 4.7비트', 540, 446, {alpha: barA * upA, color: PAL.warmHi, size: 28});
    const fq = easeInOut((t - T.fill0) / (T.fill1 - T.fill0)), lb = lerp(BAR.lo + 0.15, PB, fq);
    const mq = easeInOut((t - T.mark0) / (T.mark1 - T.mark0)), m2 = lerp(PB, TB60, mq), bandQ = smooth((t - T.band) / 0.8);
    withAlpha(c, barA, () => {
      unlitRect(stage, BAR.x0 - 40, BAR.y - 40, BAR.x1 - BAR.x0 + 80, 110, 1);
      rect(c, BAR.x0, BAR.y - BAR.h / 2, BAR.x1 - BAR.x0, BAR.h, 6, rgba('#141416', 0.9), rgba(PAL.border, 1), 2);
      // 눈금
      [[10, '10 GB'], [11, '100 GB'], [12, '1 TB'], [13, '10 TB'], [14, '100 TB'], [15, '1 PB'], [16, '10 PB']].forEach(([v, s]) => {
        const x = barX(v); line(c, [[x, BAR.y + BAR.h / 2], [x, BAR.y + BAR.h / 2 + 10]], rgba(PAL.muted, 0.9), 2);
        uText(stage, s, x, BAR.y + BAR.h / 2 + 30, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...so});
      });
      // 채움: 끝이 또렷한 선 → (s21) 60 TB 와 1 PB 사이가 흐린 띠
      if (fq > 0) {
        const xe = barX(lb), xs = barX(m2);
        c.save(); c.beginPath(); c.roundRect(BAR.x0 + 2, BAR.y - BAR.h / 2 + 2, xe - BAR.x0 - 4, BAR.h - 4, 4); c.clip();
        if (bandQ > 0 || mq > 0) {
          const solidEnd = lerp(xe, xs, Math.max(mq, bandQ));
          const g = c.createLinearGradient(solidEnd, 0, xe, 0);
          g.addColorStop(0, PAL.warm); g.addColorStop(1, rgba(PAL.warm, lerp(1, 0.18, bandQ)));
          c.fillStyle = PAL.warm; c.fillRect(BAR.x0, BAR.y - BAR.h, solidEnd - BAR.x0, BAR.h * 2);
          c.fillStyle = g; c.fillRect(solidEnd, BAR.y - BAR.h, xe - solidEnd + 1, BAR.h * 2);
        } else { c.fillStyle = PAL.warm; c.fillRect(BAR.x0, BAR.y - BAR.h, xe - BAR.x0, BAR.h * 2); }
        c.restore();
      }
    });
    // 막대의 값(큰 숫자 — 계기의 읽음). s20 의 큰 숫자가 나오면 물러난다
    const rv = fadeIn(t, T.fill1 - 0.15, 0.35) * fadeOut(t, T.grid0, 0.3);   // 차오르는 동안의 중간값은 쓰지 않는다(새 숫자 금지)
    if (rv > 0.01) bigNumber(stage, '약 1 PB', 540, 800, {alpha: rv, size: 84, sub: '연구진의 어림'});
    // 끝점(계기 끝점 — lit). 어림의 띠가 되면 좌우로 번진 흐린 끝
    if (fq > 0) {
      const xe = barX(lb), blur = bandQ;
      signalDot(stage, xe, BAR.y, lerp(8, 6, blur), PAL.warm, lerp(0.9, 0.4, blur), barA * (1 - 0.6 * blur));
      if (mq > 0) signalDot(stage, barX(m2), BAR.y, 7, PAL.cool, 0.7, barA * smooth(mq / 0.15));
    }
    // 이름표: 연구진의 어림 · 약 1 PB (위), 100조 개로 잡으면 · 약 60 TB (아래), 어림값(띠)
    const pbA = fadeIn(t, T.pbTag, 0.4) * barA;
    if (pbA > 0.01) tag(stage, '연구진의 어림 · 약 1 PB', barX(PB), BAR.y - BAR.h / 2 - 4, barX(PB) - 14, BAR.y - 106, {alpha: pbA, align: 'right', color: PAL.warmHi, size: 30});
    const tbA = smooth(mq / 0.4) * barA;
    if (tbA > 0.01) tag(stage, '시냅스 100조 개로 잡으면 · 약 60 TB', barX(m2), BAR.y + BAR.h / 2 + 4, barX(m2) - 6, BAR.y + 104, {alpha: tbA, align: 'right', color: PAL.coolHi, size: 30});
    if (bandQ > 0.01) withAlpha(c, bandQ * barA, () => {
      const xa = barX(TB60), xb = barX(PB), y = BAR.y - BAR.h / 2 - 18;
      line(c, [[xa, y + 8], [xa, y], [xb, y], [xb, y + 8]], PAL.ink, 2.5);
      uText(stage, '어림값', (xa + xb) / 2 - 40, y - 26, {role: 'display', weight: 700, size: 34, color: PAL.ink, align: 'center', ...so});
    });
    // s20: 256 GB 전화기 하나 → 4,000대 격자(80 × 50)
    const ph = fadeIn(t, T.phone, 0.35), dimQ = smooth((t - T.dim) / 0.6);
    if (ph > 0.01) {
      const x256 = barX(GB256), gq = clamp((t - T.grid0) / (T.grid1 - T.grid0)), nP = Math.floor(4000 * gq);
      const GX = 150, GY = 836, px = 9.5, py = 7.8;
      // 전화기 하나: 막대의 256 GB 자리에서 격자의 첫 칸으로
      const drop = easeInOut((t - T.phone) / Math.max(0.4, T.grid0 - T.phone));
      const fx = lerp(x256, GX, drop), fy = lerp(BAR.y + 50, GY, drop), fs = lerp(3.2, 1, drop);
      withAlpha(c, ph * lerp(1, 0.3, dimQ), () => {
        line(c, [[x256, BAR.y + BAR.h / 2], [x256, BAR.y + BAR.h / 2 + 16]], PAL.ink, 2.5);
        uText(stage, '256 GB', x256, BAR.y - BAR.h / 2 - 22, {size: 26, weight: 700, color: PAL.ink, align: 'center', alpha: 1 - smooth((t - T.dim) / 0.4), ...so});
        if (nP < 1) phoneIcon(c, fx, fy, fs);
        for (let i = 0; i < nP; i++) phoneIcon(c, GX + (i % 80) * px, GY + Math.floor(i / 80) * py, 1);
      });
      if (gq > 0 && gq < 1) {   // 채워지는 줄의 끝(지금 더해지는 전화기)
        const i = nP - 1; if (i >= 0) signalDot(stage, GX + (i % 80) * px + 3, GY + Math.floor(i / 80) * py + 4, 3.5, PAL.warm, 0.5, 1);
      }
      const bn = fadeIn(t, T.grid0 + 0.2, 0.4) * fadeOut(t, T.dim, 0.4);
      if (bn > 0.01) bigNumber(stage, '256 GB × 약 4,000대', 540, 760, {alpha: bn, size: 60});
      const cn = fadeIn(t, T.grid0, 0.3) * fadeOut(t, T.dim, 0.4);   // 계수기 = 격자에 놓인 전화기 수
      if (cn > 0.01) note(stage, `${Math.min(4000, nP).toLocaleString('en-US')}대 × 256 GB`, 540, 806, {alpha: cn, size: 26});
    }
  }
}
function phoneIcon(c, x, y, s) {
  const w = 6.2 * s, h = 6.8 * s;
  c.fillStyle = '#6E6C68'; c.beginPath(); c.roundRect(x, y, w, h, 1.4 * s); c.fill();
  c.fillStyle = '#3D3C3A'; c.fillRect(x + 1.1 * s, y + 1.2 * s, w - 2.2 * s, h - 2.6 * s);
}

// =====================================================================================================
// 내보내기
// =====================================================================================================
export const scenes2d = {origin, count, capacity};

/** 머리글: {origin: [[시각, 키커, 제목], …], …} — 장면 모음의 overlays 가 kit.headList 로 그린다. */
export function titles2d(tl) {
  const {o, n, c} = sched(tl);
  return {
    origin: [
      [o.start, '신경세포가 만나는 곳', '붙어 있지 않고, 틈을 둔다'],
      [o.s03.start, '1897 · 셰링턴', '시냅스라는 이름'],
      [o.s04.start, '그리스어', '함께 붙잡다'],
      [o.s05.start, '틈의 너비', '머리카락의 수천분의 1'],
    ],
    count: [
      [n.start, '시냅스의 수', '세포 하나에 수천 개'],
      [n.brain, '뇌 전체', '시냅스 100조 개 넘게'],
      [n.s07.start, '뇌의 용량은', '시냅스의 수와 세기'],
    ],
    capacity: [
      [c.start, '미국 솔크 연구소', '시냅스의 크기를 재다'],
      [c.s18.start, '크기의 단계와 비트', '시냅스 하나에 담기는 양'],
      [c.s19.start, '연구진의 어림', '사람 뇌는 약 1 PB'],
      [c.s21.start, '다만', '어림값일 뿐'],
    ],
  };
}

/** 소리 사건(sound.json events 에 그대로). 화면의 사건과 같은 시각에서 계산한다. 기본음 700 Hz 아래. */
export function sounds2d(tl) {
  const {o, n, c} = sched(tl), E = [];
  const r3 = v => Math.round(v * 1000) / 1000;
  const ev = (id, at, kind, params, means) => E.push({id, at: r3(at), kind, params, means});
  // origin
  o.sep.forEach((s, i) => ev(`o_sep${i + 1}`, s + o.sepDur * 0.6, 'tick', {freq: 380 + i * 40, decay: 0.09, gain_db: -22}, `맞닿은 곳 ${i + 1}이 떨어지며 틈이 생김`));
  ev('o_signal', o.sigStart, 'tone', {freq: 196, dur: o.sigArrive - o.sigStart, wave: 'sine', attack: 0.3, release: 0.3, gain_db: -30, glide_to: 247}, '신호 점이 축삭을 따라 내려옴');
  ev('o_ring', o.ring, 'tone', {freq: 330, dur: 0.5, wave: 'tri', attack: 0.01, release: 0.4, gain_db: -26}, '추적 고리 — 세포가 만나는 자리');
  ev('o_cross', o.cross, 'tick', {freq: 600, decay: 0.05, gain_db: -26, repeat: 4, interval: 0.07}, '작은 점들이 틈을 건넘');
  ev('o_lock', o.wordMeet, 'tick', {freq: 290, decay: 0.12, click: 0.5, gain_db: -20}, 'syn 과 haptein 이 맞물림');
  ev('o_merge', o.wordMerge, 'tone', {freq: 392, dur: 0.6, wave: 'sine', attack: 0.02, release: 0.5, gain_db: -28}, 'synapse 가 됨');
  {
    const pts = [], N = 24;
    for (let i = 0; i <= N; i++) { const q = i / N, k = easeInOut(q); pts.push([r3(q * (o.zoom1 - o.zoom0)), Math.round(180 + 420 * k), r3(0.35 + 0.4 * Math.sin(Math.PI * q))]); }
    ev('o_zoom', o.zoom0, 'chirp', {points: pts, gain_db: -30}, '줌 자의 배율이 ×1 → ×4,000 (높이 = log 배율)');
  }
  ev('o_land', o.land1 - 0.1, 'tick', {freq: 260, decay: 0.15, click: 0.4, gain_db: -20}, '자가 틈 위에 내려앉음 — 20 nm');
  // count — 켜지는 점(계수기)
  for (let i = 1; i <= 16; i++) ev(`n_dot${i}`, lerp(n.dots0, n.dots1, i / 16), 'tick', {freq: 520 + (i % 4) * 30, decay: 0.04, gain_db: -30}, `시냅스 점 ${i * 15}개째 켜짐(계수기 ${Math.round(7000 * i / 16)})`);
  ev('n_out', n.out0, 'whoosh', {dur: n.out1 - n.out0, f_start: 600, f_end: 200, gain_db: -32}, '세포가 점 하나로 물러남');
  {
    // 격자가 채워짐: 간격이 좁아지는 tick 무리(1,156점 — 수가 많음 = 빽빽함)
    let k = 0; for (let q = 0.02; q < 1; q += 0.012 + 0.07 * (1 - q) ** 2) { ev(`n_grid${++k}`, lerp(n.grid0, n.grid1, q), 'tick', {freq: 440 + (k % 5) * 35, decay: 0.03, gain_db: -32 + 4 * q}, '격자에 시냅스 점이 채워짐'); }
  }
  ev('n_dim', n.dim, 'tone', {freq: 147, dur: 0.6, wave: 'sine', attack: 0.05, release: 0.5, gain_db: -30}, '세포 점이 회색으로 — 세포의 수가 아니라');
  ev('n_num', n.num, 'tick', {freq: 330, decay: 0.1, gain_db: -24}, '괄호 — 수');
  ev('n_str', n.str, 'tone', {freq: 262, dur: 0.9, wave: 'tri', attack: 0.05, release: 0.6, gain_db: -26, glide_to: 392}, '점의 크기가 제각각 — 세기');
  // capacity
  ev('c_sweep', c.sweep0, 'whoosh', {dur: c.sweep1 - c.sweep0, f_start: 250, f_end: 650, q: 1.5, gain_db: -34}, '단면 판이 상자를 훑음');
  CAP.blobs.map(b => b.x).sort((a, b) => a - b).forEach((x, i) => { if (i % 2 === 0) ev(`c_seen${i / 2 + 1}`, c.sweep0 + (x - 0.3) / CAP.BX * (c.sweep1 - c.sweep0), 'tick', {freq: 480 + (i % 3) * 40, decay: 0.035, gain_db: -32}, '시냅스 덩이가 판에 걸려 드러남(크기를 잼)'); });
  for (let i = 0; i < 13; i++) ev(`c_slot${i + 1}`, lerp(c.fly0, c.fly1, 0.35 + 0.6 * i / 12), 'tick', {freq: 300 + i * 25, decay: 0.05, gain_db: -28}, '덩이가 크기순 칸에 줄을 섬');
  ev('c_levels', c.levels, 'tone', {freq: 294, dur: 0.6, wave: 'tri', release: 0.5, gain_db: -26}, '큰 숫자 26단계');
  {
    const pts = [], N = 20; for (let i = 0; i <= N; i++) { const q = i / N, lv = 2 + 24 * easeInOut(q); pts.push([r3(q * (c.bits1 - c.bits0)), Math.round(220 + 60 * Math.log2(lv)), 0.5]); }
    ev('c_bits', c.bits0, 'chirp', {points: pts, gain_db: -30}, '비트 자의 표식 2 → 26단계(높이 = 비트)');
  }
  {
    const pts = [], N = 20; for (let i = 0; i <= N; i++) { const q = i / N, lb = lerp(BAR.lo + 0.15, PB, easeInOut(q)); pts.push([r3(q * (c.fill1 - c.fill0)), Math.round(160 + 65 * (lb - BAR.lo)), 0.45]); }
    ev('c_fill', c.fill0, 'chirp', {points: pts, gain_db: -30}, '저장 막대가 1 PB 까지 차오름(높이 = log 바이트)');
  }
  ev('c_pb', c.pbTag, 'tick', {freq: 520, decay: 0.12, gain_db: -24}, '연구진의 어림 · 약 1 PB');
  ev('c_phone', c.phone, 'tick', {freq: 600, decay: 0.06, gain_db: -26}, '256 GB 전화기 하나');
  {
    let k = 0; for (let q = 0.02; q < 1; q += 0.012 + 0.07 * (1 - q) ** 2) ev(`c_grid${++k}`, lerp(c.grid0, c.grid1, q), 'tick', {freq: 420 + (k % 4) * 40, decay: 0.03, gain_db: -32 + 4 * q}, '전화기 격자가 채워짐(4,000대)');
  }
  ev('c_mark', c.mark0, 'tone', {freq: 523, dur: c.mark1 - c.mark0, wave: 'sine', attack: 0.05, release: 0.3, gain_db: -28, glide_to: 330}, '둘째 표식이 1 PB 에서 60 TB 로 내려감');
  ev('c_band', c.band, 'noise', {dur: 1.0, low: 200, high: 600, attack: 0.3, release: 0.6, gain_db: -34}, '막대 끝이 흐린 띠로 — 어림값');
  return E;
}
