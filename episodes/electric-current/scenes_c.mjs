// 88 전류 — 작업자 C 의 장면: ac(s18~s19) · transformer(s20~s22). PLAN.md 4절(ac·transformer)·5절(머리글)·6절(소리).
//
// 내보내는 것: scenesC = {ac, transformer}, titlesC(tl), soundsC(tl). 장면은 y 290~1240 안의 그림과 계기만 그린다
// (바탕·머리글·자막·진행 막대·질감 층은 scenes.mjs 의 overlays 와 render.mjs).
// 같은 시계: 모든 사건 시각은 sched(tl) 이 타임라인의 문장·낱말(tts 표기) 시각에서 한 번 계산하고, 화면과 소리(soundsC)가 같은 표를 읽는다.
//
// 교류(화면 60배 느리게 = 1 Hz): 고리 전체의 전자가 '함께' 제자리에서 오간다 — 변위 x = A·sin(2π·τ), A = 9 px(과장, 칩이 말한다), 순 이동 0.
//   전자를 미는 힘(화살표, lit)은 전자의 속도와 같은 박자: 방향 = cos 의 부호, 알파 = |cos|(뒤집히는 순간 0 을 지남).
//   전구 밝기 = 0.8 + 0.2·cos²(전력 ∝ 전류² — 0.9 ± 0.1 의 잔물결). 자기장 세기 B ∝ cos(전류), 점선의 자리 ∝ sin(∫B).
//   에너지 흐름선의 밝기 ∝ cos²(전력은 늘 콘센트 → 전구 쪽 — 흐름의 방향은 뒤집히지 않는다).
// 변압기: 두 코일 사이의 틈을 건너는 전자는 없다(두 고리의 전자는 각자의 길에서만 그려진다). 에너지 흐름선은 전선 밖(띠 가장자리에서 16 px).
//
// PLAN 과 다르게 한 것(까닭은 보고에도):
//   · 두 고리의 높이를 큰 고리와 같게(y 560~1170) — 스위치·콘센트·전구가 제자리에 있어 갈라짐·붙음이 끊기지 않는다.
//     안쪽 변은 철심 다리 가운데(x 370 · 570)를 지난다. 길은 trafo.rrPath(s = 0 이 큰 고리와 같은 스위치 오른쪽 접점)로 만들고
//     circuit.drawWire·drawElectrons 로 그린다(같은 생김새). makePath 대신 rrPath 를 쓴 것은 가릴 구간(코일·콘센트·스위치 틈)을 정확히 정하려고.
//   · ac 의 1초 띠 계기는 s19 에서 돋보기가 열릴 때 물러난다(같은 자리 — 둘을 함께 두면 겹친다).
//   · 이름표가 한 화면에 셋을 넘지 않도록 '철심' 은 s21 시작에 나오고(그때 '들어오는/나가는 전선' 이 물러남), '떨어져 있다' 는 '무선' 에 물러난다.
import {
  PAL, so, fadeIn, fadeOut, win, unlitRect, uText, label, tag, bigNumber, chip,
  rgba, clamp, lerp, smooth, easeInOut, line, circle, withAlpha, lit, electronDot, tracerRing,
} from './kit.mjs';
import * as C from './circuit.mjs';
import {TF, rrPath, sRanges, drawCore, drawCoil, drawField, drawEnergy, drawWireless, drawSecondBand, BAND, LOOP_ENERGY, drawELines, drawRings} from './trafo.mjs';

const TAU = Math.PI * 2;
const AMP = 9;                                  // 고리에서 오가는 변위(px) — PLAN 3절
const CHIP_AC = '60배 느리게 · 떨림은 과장', CHIP_TF = '느리게 · 떨림은 과장';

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
  // ---------------- ac ----------------
  const a = {start: sc('ac').start, end: sc('ac').end, s18: S('s18'), s19: S('s19')};
  a.src = w('s18', '콘센트', 0.08);              // 건전지 → 콘센트(0.6초)
  a.osc = a.src + 0.6;                           // 고리 전체가 함께 오가기 시작(진폭 0 → 9 px, 0.5초)
  a.n60 = w('s18', '예순번씩', 0.45);             // 큰 숫자 '1초에 60번'
  a.band0 = a.src + 0.2;                         // 1초 띠 계기
  a.mag = a.s19.start - 0.1;                     // 돋보기가 열림(0.6초), 띠는 물러남
  a.ghost1 = a.mag + 0.6 + 2.0;                  // '직류라면 →' 잔상(처음 2초)
  a.amp = w('s19', '만분의', 0.15);              // 꺾쇠 자 '오가는 폭'
  a.zero = w('s19', '제자리에서', 0.45);          // '순 이동 0'
  a.bulb = w('s19', '전구는', 0.8);              // '전구 켜짐'
  a.magOut = a.end - 0.5;                        // 돋보기 닫힘(0.4초) → transformer 로
  // ---------------- transformer ----------------
  const f = {start: sc('transformer').start, end: sc('transformer').end, s20: S('s20'), s21: S('s21'), s22: S('s22')};
  f.split0 = f.start; f.split1 = f.start + 1.0;  // 고리가 둘로 갈라짐
  f.inL = w('s20', '들어오는', 0.45);
  f.outR = w('s20', '나가는', 0.6);
  f.gap = w('s20', '떨어져', 0.85);              // 틈 점선 + '떨어져 있다' + '틈을 건넌 전자 0개'
  f.core = f.s21.start;                          // '철심' 이름표, 앞 두 이름표 물러남
  f.field = w('s21', '자기장을', 0.15);           // 자기장 선이 왼쪽 코일 → 철심 → 오른쪽 코일로(0.6초)
  f.wl = w('s21', '무선', 0.6);                  // 무선 충전 판
  f.wlOut = f.s21.end + 0.25;                    // 판 물러남(보완 1: 전에는 s22.start − 0.2)
  f.en21 = f.field + 0.6;                        // s21: 에너지 흐름선이 콘센트 → 틈 → 전구로 번짐(1.2초)
  f.energy = f.s22.start + 0.2;                  // 에너지 흐름선이 콘센트에서 전구로 번짐(1.2초)
  f.meter = w('s22', '나르는', 0.3);              // 읽을거리 줄의 두 줄 계기
  f.calm = f.end - 1.4;                          // 떨림·자기장·에너지가 잦아듦(0.5초)
  f.merge0 = f.s21.end + 0.45; f.merge1 = f.merge0 + 0.6;   // 두 고리가 다시 하나로(보완 1: s22 는 큰 고리, 콘센트 그대로)
  f.cloak = w('s22', '전선', 0.55) - 0.1;        // 전기장 선·자기장 고리가 콘센트 쪽부터 번짐(0.7초)
  f.eTag = w('s22', '전기장과', 0.65); f.bTag = w('s22', '자기장으로', 0.78);
  f.toBat = f.end - 0.9;                         // 콘센트 → 건전지(0.5초) — 전에는 merge0 가 맡던 일
  f.swOff = f.end - 0.25;                        // 스위치 열림 → 같은 프레임에 전구 꺼짐
  const out = {a, f};
  CACHE.set(tl, out);
  return out;
}

// 교류의 변위와 속도의 박자(τ = 화면 초, 1 Hz). amp = 0..1 진폭 배수.
const osc = (t, t0) => ({sin: Math.sin(TAU * (t - t0)), cos: Math.cos(TAU * (t - t0))});

/** 고리의 빈 구간: 스위치 틈, 전원(건전지 반 길이 105 → 콘센트 반지름 62), 전구. */
const srcGaps = sk => { const h = lerp(105, 62, sk); return [[2380, 2460], [C.S_BAT - h, C.S_BAT + h], [697, 813]]; };

// =====================================================================================================
// ac — s18~s19
// =====================================================================================================
function ac(stage, t, p, ctx) {
  const {a} = sched(ctx.tl), c = stage.ctx;
  const sk = smooth((t - a.src) / 0.6);
  const ampK = smooth((t - a.osc) / 0.5) * (1 - smooth((t - (a.end - 0.4)) / 0.4) * 0);   // 장면 끝까지 떤다(transformer 가 이어받음)
  const {sin, cos} = osc(t, a.osc), on = t >= a.osc;
  const shift = on ? AMP * ampK * sin : 0;
  const v = on ? ampK * cos : 0;                                          // 속도(정규화) — 힘·전류의 박자
  const arrowsA = on ? Math.abs(v) * 0.9 : 0.55 * (1 - sk);              // 콘센트 전: 직류의 힘 화살표(은은히), 바뀌는 동안 사라짐
  const dir = on ? (v >= 0 ? 1 : -1) : 1;
  const bulb = on ? lerp(1, 0.8 + 0.2 * cos * cos, ampK) : 1;
  // drawCircuit 과 같은 순서로 하나씩 그린다 — 전원 자리의 빈 구간을 건전지(210 px) → 콘센트(지름 120)로 줄이려고(전선이 콘센트 가장자리까지 자란다)
  const gaps = srcGaps(sk);
  C.drawWire(stage, {gaps});
  C.drawElectrons(stage, {t, shift, hide: gaps, tracer: 1});
  if (arrowsA > 0.01) C.drawFront(stage, {arrows: arrowsA, dir, cw: null, ccw: null, hide: gaps});
  C.drawBattery(stage, {k: sk});
  C.drawSwitch(stage, 1);
  C.lightPool(stage, bulb);
  C.drawBulb(stage, bulb);
  C.drawLabels(stage, {bat: fadeIn(t, a.src + 0.3, 0.4) * fadeOut(t, a.mag, 0.4), batText: '콘센트'});

  // 시간 칩 · 큰 숫자
  chip(stage, CHIP_AC, 540, 318, {alpha: fadeIn(t, a.src, 0.4)});
  bigNumber(stage, '1초에 60번', 540, 408, {size: 64, color: PAL.coolHi, alpha: fadeIn(t, a.n60, 0.35), sub: '집 전기 · 60 Hz'});

  // 1초 띠 계기(s18) — s19 의 돋보기가 열릴 때 물러난다
  drawSecondBand(stage, t - a.osc, fadeIn(t, a.band0, 0.4) * fadeOut(t, a.mag - 0.15, 0.35));

  // 돋보기(s19): 추적 전자가 가운데 세로선 둘레를 좌우로 오간다(같은 1 Hz). 순 이동 0.
  const mk = smooth((t - a.mag) / 0.6) * (1 - smooth((t - a.magOut) / 0.4));
  if (mk > 0.01) {
    const tr = C.tracerXY(shift, C.LOOP, t);
    C.magnifier(stage, {cx: 440, cy: 880, R: 215, from: [tr.x, tr.y], k: mk}, (cc, box) => magInside(stage, cc, box, t, a, shift / AMP));
  }
  // '전구 켜짐'
  tag(stage, '전구 켜짐', 776, 912, 770, 1062, {alpha: fadeIn(t, a.bulb, 0.35) * fadeOut(t, a.magOut, 0.35), align: 'right', color: PAL.warmHi});
}

/** 돋보기 안: 확대한 전선 띠(가로)와 전자들(함께 오감), 추적 전자, 가운데 세로선, 오가는 폭 꺾쇠 자, 순 이동 0, 직류의 잔상. x = 정규화 변위(−1..1). */
function magInside(stage, c, box, t, a, x) {
  const {cx, cy, R} = box, s = box.scale, X = 105 * s * x;            // 확대한 진폭 105 px(과장 — 칩이 말한다)
  const by0 = cy - 62 * s, bh = 124 * s;
  // 전선 띠(관의 명암)
  c.fillStyle = PAL.wireLo; c.fillRect(cx - R, by0, 2 * R, bh);
  c.fillStyle = PAL.wire; c.fillRect(cx - R, by0 + 4 * s, 2 * R, bh - 14 * s);
  c.fillStyle = rgba(PAL.wireHi, 0.8); c.fillRect(cx - R, by0 + 6 * s, 2 * R, 16 * s);
  // 가운데 세로선(제자리)
  line(c, [[cx, by0 - 26 * s], [cx, by0 + bh + 26 * s]], rgba(PAL.line, 0.75), 2, {dash: [8, 7]});
  // 전자: 세 줄, 간격 52 — 모두 같은 X 만큼(함께)
  const rows = [-34, 0, 34];
  for (let r = 0; r < 3; r++) for (let i = -5; i <= 5; i++) {
    const ox = i * 52 + (r === 1 ? 0 : 26), id = r * 31 + i;
    const jx = 2.5 * Math.sin(t * (5 + (id % 4)) + id), jy = 2.5 * Math.sin(t * (6.3 + (id % 3)) + id * 1.7);
    electronDot(c, cx + (ox + jx) * s + X, cy + (rows[r] + jy) * s, 11 * s, 1);
    if (r === 1 && i === 0) tracerRing(c, cx + (ox + jx) * s + X, cy + jy * s, 22 * s, 1);   // 추적 전자(고리의 표식과 같은 모양)
  }
  if (box.k < 0.9) return;
  const ka = smooth((box.k - 0.9) / 0.1);
  withAlpha(c, ka, () => {
    // 꺾쇠 자: 오가는 폭(−105 … +105)
    const ya = by0 - 40, aa = fadeIn(t, a.amp, 0.35);
    withAlpha(c, aa, () => {
      line(c, [[cx - 105, ya + 10], [cx - 105, ya], [cx + 105, ya], [cx + 105, ya + 10]], PAL.line, 3);
      uText(stage, '오가는 폭 약 0.0002 mm', cx, ya - 26, {size: 28, weight: 700, color: PAL.ink, align: 'center'});
    });
    // 순 이동 0
    uText(stage, '순 이동 0', cx, by0 + bh + 66, {role: 'display', size: 40, weight: 700, color: PAL.coolHi, align: 'center', alpha: fadeIn(t, a.zero, 0.35)});
    // 직류라면 → (한색 점선 잔상, 처음 2초)
    const ga = fadeIn(t, a.mag + 0.4, 0.3) * fadeOut(t, a.ghost1, 0.5);
    if (ga > 0.01) withAlpha(c, ga * 0.85, () => {
      const y = by0 + bh + 22;
      line(c, [[cx + 10, y], [cx + 140, y]], PAL.coolHi, 3, {dash: [9, 7]});
      line(c, [[cx + 128, y - 9], [cx + 142, y], [cx + 128, y + 9]], PAL.coolHi, 3);
      uText(stage, '직류라면', cx - 6, y, {size: 28, weight: 700, color: PAL.coolHi, align: 'right'});
    });
  });
}

// =====================================================================================================
// transformer — s20~s22
// =====================================================================================================
const BIG_TOP = 140, BIG_BOT = 1370;            // 큰 고리에서 x = 470 인 윗변·아랫변의 s
const COIL_Y = [TF.core.y0 - 8, TF.core.y1 + 8];   // 안쪽 변의 전선은 철심 다리 위에서 비우고, 코일과 끌어낸 줄이 그 자리를 맡는다
/** 갈라진 정도 k(0 = 큰 고리 하나, 1 = 두 고리)에 따른 그림 상태. */
function splitGeom(k) {
  if (k < 0.35) return {big: true, g: 115 * smooth(k / 0.35)};
  const q = easeInOut((k - 0.35) / 0.65);
  const xL = lerp(425, TF.L.x1, q), xR = lerp(515, TF.R.x0, q);
  const PL = rrPath(TF.L.x0, TF.L.y0, xL, TF.L.y1, TF.L.r, 330), PR = rrPath(xR, TF.R.y0, TF.R.x1, TF.R.y1, TF.R.r, 0);
  return {big: false, q, PL, PR, xL, xR};
}
// 두 고리의 길은 마지막 모습에서 자주 쓰이므로 한 번만 만든다(전자 목록이 길 객체마다 캐시된다).
const PL1 = rrPath(TF.L.x0, TF.L.y0, TF.L.x1, TF.L.y1, TF.L.r, 330), PR1 = rrPath(TF.R.x0, TF.R.y0, TF.R.x1, TF.R.y1, TF.R.r, 0);
const HIDE_CACHE = new Map();
function hidesFor(P, side, q, sk = 1) {
  const key = `${side}:${P.box.x0}:${P.box.x1}:${q.toFixed(3)}:${sk.toFixed(3)}`;
  if (HIDE_CACHE.has(key)) return HIDE_CACHE.get(key);
  const {x0, x1} = P.box, inner = side === 'L' ? x1 : x0;
  const preds = [];
  if (side === 'L') {
    preds.push((x, y) => y < 580 && x > 250 && x < 330);                             // 스위치 틈
    preds.push((x, y) => x < 150 && Math.abs(y - 865) < lerp(105, 62, sk));            // 콘센트(반지름 62) · 건전지(반 길이 105)
  } else preds.push((x, y) => x > 790 && Math.abs(y - 865) < 58);                     // 전구
  // 안쪽 변: 코일 구간은 늘 비우고(코일이 그 자리의 전선), 갈라지는 동안은 모서리에서부터 자라 나온다
  const grow = q;                                                                      // 0 → 안쪽 변 전체가 빔, 1 → 다 보임
  preds.push((x, y) => Math.abs(x - inner) < 30 && y > COIL_Y[0] && y < COIL_Y[1]);
  if (grow < 1) {
    const r = P.box.r, ym = 865, half = (TF.L.y1 - TF.L.y0) / 2 + r * 1.2;
    const lim = (1 - grow) * half;                                                     // 가운데에서 위아래로 lim 만큼 빔
    preds.push((x, y) => (side === 'L' ? x > inner - r - 1 : x < inner + r + 1) && Math.abs(y - ym) < lim);
  }
  const pred = (x, y) => preds.some(f => f(x, y));
  const out = sRanges(P, pred, 2).map(([s0, s1]) => [s0 - 2, s1 + 2]);
  if (HIDE_CACHE.size > 400) HIDE_CACHE.clear();
  HIDE_CACHE.set(key, out);
  return out;
}

function transformer(stage, t, p, ctx) {
  const {a, f} = sched(ctx.tl), c = stage.ctx;
  // 갈라짐(앞 1초)·붙음(끝 0.9초)
  const k = smooth((t - f.split0) / (f.split1 - f.split0)) * (1 - smooth((t - f.merge0) / (f.merge1 - f.merge0)));
  const calm = 1 - smooth((t - f.calm) / 0.5);                         // 떨림·자기장·에너지가 잦아듦
  const {sin, cos} = osc(t, a.osc);                                   // ac 와 같은 박자(끊기지 않게)
  const shift = AMP * calm * sin, v = calm * cos;
  const sk = 1 - smooth((t - f.toBat) / 0.5);                         // 콘센트 → 건전지
  const swK = t < f.swOff ? 1 : 0;                                    // 스위치(끝에서 열림)
  const bulb = t < f.swOff ? lerp(1, 0.8 + 0.2 * cos * cos, calm) : 0;
  const G = splitGeom(k), deco = G.big ? 0 : G.q;                     // 철심·코일은 갈라짐 뒷부분에 나타난다

  // 무대: 전선·전자 → 힘 화살표 → 콘센트·스위치 → 빛 웅덩이·전구 → 철심·코일 → 자기장(철심) → 에너지 흐름
  //   s22(큰 고리): 전선·전자 → 콘센트·스위치 → 빛 웅덩이·전구 → 전기장 선 → 자기장 고리 → 에너지 흐름 → 글자
  if (G.big) {
    const gaps = [...srcGaps(sk), [BIG_TOP - G.g, BIG_TOP + G.g], [BIG_BOT - G.g, BIG_BOT + G.g]].filter(([s0, s1]) => s1 > s0 + 0.5);
    C.drawWire(stage, {gaps});
    C.drawElectrons(stage, {t, shift, hide: gaps, tracer: 1});
    const ar = Math.abs(v) * 0.9 * (1 - smooth((t - f.energy) / 0.6));   // s22 의 에너지 흐름선이 같은 자리(전선 바깥)를 지나므로 물러남
    if (ar > 0.01) C.drawFront(stage, {arrows: ar, dir: v >= 0 ? 1 : -1, cw: null, ccw: null, hide: gaps});
  } else {
    const final = G.q >= 0.999, PL = final ? PL1 : G.PL, PR = final ? PR1 : G.PR;
    const hL = hidesFor(PL, 'L', G.q, sk), hR = hidesFor(PR, 'R', G.q, sk);
    C.drawWire(stage, {path: PL, gaps: hL}); C.drawWire(stage, {path: PR, gaps: hR});
    C.drawElectrons(stage, {path: PL, t, shift, hide: hL, tracer: 1});
    C.drawElectrons(stage, {path: PR, t, shift, hide: hR, tracer: 0});
    const ar = Math.abs(v) * 0.9 * (1 - smooth((t - f.en21) / 0.6) * 0.75);   // 에너지 흐름이 나오면 화살표는 낮춘다(헷갈리지 않게)
    if (ar > 0.01) {
      C.drawFront(stage, {path: PL, arrows: ar, dir: v >= 0 ? 1 : -1, cw: null, ccw: null, hide: hL});
      C.drawFront(stage, {path: PR, arrows: ar, dir: v >= 0 ? 1 : -1, cw: null, ccw: null, hide: hR});
    }
  }
  C.drawBattery(stage, {k: sk});
  C.drawSwitch(stage, swK);
  C.lightPool(stage, bulb);
  C.drawBulb(stage, bulb);
  drawCore(stage, deco);                                              // 철심은 전선 위(안쪽 변의 전선이 다리를 지나는 곳은 코일이 맡는다)
  drawCoil(stage, TF.L.x1, deco, deco); drawCoil(stage, TF.R.x0, deco, deco);

  // 자기장(s21~): 철심 속을 도는 두 겹의 고리. 교류 박자로 세기·방향이 바뀐다.
  const fieldA = fadeIn(t, f.field, 0.15) * calm * deco;
  drawField(stage, {B: cos, disp: 12 * sin, reveal: smooth((t - f.field) / 0.6), a: fieldA});
  // s21: 에너지 흐름선이 변압기의 길(콘센트 → 틈 → 전구)을 따라 번진다 — 틈을 건너는 것은 에너지뿐
  drawEnergy(stage, t, {a: fadeIn(t, f.en21, 0.3) * fadeOut(t, f.merge0 - 0.15, 0.25) * deco, k: cos * cos, reveal: smooth((t - f.en21) / 1.2)});
  // s22(큰 고리): 전기장 선(윗전선 ↔ 아랫전선) · 자기장 고리(전선을 감쌈) · 에너지 흐름(전선 안팎, 콘센트 → 전구)
  if (G.big) {
    const clA = fadeIn(t, f.cloak, 0.2) * calm, clR = smooth((t - f.cloak) / 0.7);
    drawELines(stage, {a: clA, E: cos, reveal: clR});
    drawRings(stage, {a: clA, B: cos, reveal: clR});
    drawEnergy(stage, t, {routes: LOOP_ENERGY, a: fadeIn(t, f.energy, 0.3) * calm, k: cos * cos, reveal: smooth((t - f.energy) / 1.2)});
  }
  label(stage, '에너지', TF.gap.x, 865, {color: PAL.warmHi, alpha: fadeIn(t, f.en21 + 0.5, 0.3) * fadeOut(t, f.merge0 - 0.2, 0.3)});
  label(stage, '전기장', 420, 880, {color: PAL.warmHi, alpha: fadeIn(t, f.eTag, 0.3) * fadeOut(t, f.calm, 0.3)});
  label(stage, '자기장', 620, 652, {color: PAL.warmHi, alpha: fadeIn(t, f.bTag, 0.3) * fadeOut(t, f.calm, 0.3)});

  // 틈: 세로 점선(창 안, 가운데 글자 자리는 비움) + '떨어져 있다' — 에너지 흐름선이 틈을 건너기 전에 물러남
  const gapA = fadeIn(t, f.gap, 0.35) * fadeOut(t, f.en21 - 0.1, 0.4);
  if (gapA > 0.01) withAlpha(c, gapA, () => {
    line(c, [[TF.gap.x, TF.gap.y0], [TF.gap.x, 812]], rgba(PAL.line, 0.85), 2.5, {dash: [9, 8]});
    line(c, [[TF.gap.x, 918], [TF.gap.x, TF.gap.y1]], rgba(PAL.line, 0.85), 2.5, {dash: [9, 8]});
    label(stage, '떨어져', TF.gap.x, 846, {size: 28});
    label(stage, '있다', TF.gap.x, 884, {size: 28});
  });
  // 이름표
  const inA = fadeIn(t, f.inL, 0.35) * fadeOut(t, f.core, 0.4), outA = fadeIn(t, f.outR, 0.35) * fadeOut(t, f.core, 0.4);
  if (inA > 0.01) { label(stage, '들어오는', 250, 690, {alpha: inA}); label(stage, '전선', 250, 728, {alpha: inA}); }
  if (outA > 0.01) { label(stage, '나가는', 690, 690, {alpha: outA}); label(stage, '전선', 690, 728, {alpha: outA}); }
  label(stage, '콘센트', 250, 865, {alpha: fadeIn(t, f.split1, 0.4) * fadeOut(t, f.inL - 0.2, 0.3)});
  label(stage, '철심', TF.gap.x, 1106, {alpha: fadeIn(t, f.core, 0.35) * fadeOut(t, f.merge0 - 0.2, 0.3)});
  label(stage, '자기장', TF.gap.x, 632, {alpha: fadeIn(t, f.field + 0.3, 0.35) * fadeOut(t, f.merge0 - 0.2, 0.3), color: PAL.warmHi});

  // 읽을거리 줄: 칩, '틈을 건넌 전자 0개', 무선 충전 판, 두 줄 계기
  chip(stage, CHIP_TF, 540, 318, {alpha: fadeIn(t, f.start + 0.2, 0.4) * fadeOut(t, f.calm, 0.3)});
  const zA = fadeIn(t, f.gap, 0.3) * fadeOut(t, f.wl - 0.3, 0.3);
  if (zA > 0.01) withAlpha(c, zA, () => {
    const w1 = stage.measure('틈을 건넌 전자 ', {role: 'display', size: 44, weight: 700}), w2 = stage.measure('0개', {role: 'display', size: 64, weight: 700}), x0 = 540 - (w1 + w2) / 2;
    uText(stage, '틈을 건넌 전자', x0, 412, {role: 'display', size: 44, weight: 700, color: PAL.ink, ...so});
    uText(stage, '0개', x0 + w1, 408, {role: 'display', size: 64, weight: 700, color: PAL.coolHi, ...so});
  });
  const wlA = fadeIn(t, f.wl, 0.4) * fadeOut(t, f.wlOut, 0.4);
  if (wlA > 0.01) {
    drawWireless(stage, {a: wlA, B: cos, disp: 12 * sin, k: smooth((t - f.wl - 0.25) / 0.4)});
    uText(stage, '무선 충전', 312, 384, {size: 30, weight: 700, color: PAL.ink, alpha: wlA});
  }
  const mA = fadeIn(t, f.meter, 0.4) * fadeOut(t, f.calm, 0.3);
  if (mA > 0.01) withAlpha(c, mA, () => {
    uText(stage, '에너지 — 콘센트 → 전구', 540, 392, {role: 'display', size: 42, weight: 700, color: PAL.warmHi, align: 'center', ...so});
    uText(stage, '전자 — 제자리', 540, 456, {role: 'display', size: 42, weight: 700, color: PAL.coolHi, align: 'center', ...so});
  });
}

export const scenesC = {ac, transformer};

// =====================================================================================================
// 머리글(PLAN 5절)
// =====================================================================================================
export function titlesC(tl) {
  const {a, f} = sched(tl);
  const KA = '집 콘센트 · 교류', KF = '충전기 속 변압기 · 원리만 그린 도식';
  return {
    ac: [[a.start, KA, '전자는 1초에 60번 오간다'], [a.s19.start, KA, '제자리에서 떨어도 불은 켜진다']],
    transformer: [[f.start, KF, '두 전선은 떨어져 있다'], [f.s21.start, KF, '에너지는 자기장을 타고 건넌다'],
      [f.s22.start, '에너지의 길 · 물리학의 설명', '나르는 것은 전기장과 자기장']],
  };
}

// =====================================================================================================
// 소리(PLAN 6절) — sound.json events 에 그대로. 화면의 사건과 같은 시각(sched). 기본음 700 Hz 아래.
// =====================================================================================================
export function soundsC(tl) {
  const {a, f} = sched(tl), E = [];
  const r3 = v => Math.round(v * 1000) / 1000;
  const ev = (id, at, kind, params, means) => { if (Number.isFinite(at) && at >= 0 && at < tl.duration) E.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, freq, means, gain = -30) => ev(id, at, 'tick', {freq, decay: 0.06, gain_db: gain}, means);
  // ac
  tick('c_src', a.src, 300, '건전지가 콘센트로 바뀜');
  ev('c_hum', a.osc, 'tone', {freq: 120, dur: r3(f.calm + 0.5 - a.osc), wave: 'sine', attack: 0.5, decay: 0.01, sustain: 1, release: 0.5, harmonics: [1, 0.3, 0.1], gain_db: -37},
    '교류의 낮은 웅 소리(120 Hz — 변압기가 실제로 내는 소리의 높이, 설명용). 고리가 오가기 시작해서 변압기 끝에서 잦아들 때까지');
  for (let n = 1; a.osc + n < a.mag; n++) tick(`c_back${n}`, a.osc + n, 220, `1초 띠의 '왔다 갔다 ${n}번' — 한 번 오갈 때마다`, -36);
  ev('c_60', a.n60, 'tone', {freq: 262, dur: 0.5, wave: 'sine', attack: 0.01, release: 0.45, harmonics: [1, 0.25], gain_db: -30}, "큰 숫자 '1초에 60번'");
  ev('c_mag', a.mag, 'whoosh', {dur: 0.6, f_start: 200, f_end: 500, q: 1.4, gain_db: -33}, '돋보기가 추적 전자에서 열림');
  tick('c_zero1', a.zero, 196, "'순 이동 0'", -31);
  ev('c_lamp', a.bulb, 'swell', {freqs: [220, 330], dur: 0.6, attack: 0.2, gain_db: -34}, "'전구 켜짐'");
  // transformer
  ev('c_split', f.split0, 'whoosh', {dur: 1.0, f_start: 400, f_end: 180, q: 1.4, gain_db: -32}, '고리가 둘로 갈라지고 철심·코일이 나타남');
  tick('c_in', f.inL, 262, "이름표 '들어오는 전선'", -34);
  tick('c_out', f.outR, 294, "이름표 '나가는 전선'", -34);
  tick('c_zero', f.gap, 330, "'틈을 건넌 전자 0개'", -28);
  ev('c_field', f.field, 'swell', {freqs: [196, 294], dur: 1.0, attack: 0.35, gain_db: -31}, '자기장이 왼쪽 코일 → 철심 → 오른쪽 코일로 건너감');
  tick('c_wl1', f.wl, 392, '무선 충전 판 — 충전판', -32);
  tick('c_wl2', f.wl + 0.25, 440, '무선 충전 판 — 휴대전화(두 코일 사이 자기장)', -32);
  tick('c_en21', f.en21, 247, '에너지 흐름선이 틈을 건너 전구로', -33);
  ev('c_merge', f.merge0, 'whoosh', {dur: 0.6, f_start: 180, f_end: 420, q: 1.4, gain_db: -33}, '두 고리가 다시 하나로 — 큰 고리, 콘센트 그대로');
  ev('c_energy', f.energy, 'swell', {freqs: [165, 247], dur: 1.4, attack: 0.5, gain_db: -33}, '에너지 흐름선이 콘센트에서 전구로 번짐(큰 고리)');
  ev('c_cloak', f.cloak, 'swell', {freqs: [196, 294], dur: 0.9, attack: 0.3, gain_db: -32}, '전기장 선과 자기장 고리가 드러남');
  tick('c_tobat', f.toBat, 300, '콘센트가 건전지로 바뀜(close 로 넘김)', -32);
  tick('c_swoff', f.swOff, 360, '스위치 열림 → 전구 꺼짐(close 로 넘김)');
  return E;
}
