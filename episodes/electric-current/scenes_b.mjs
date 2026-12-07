// 88 전류 — 작업자 B 의 장면: sea(s05~s08) · loop(s16~s17). PLAN.md 4절(sea·loop)·5절(머리글)·6절(소리).
//
// 내보내는 것: scenesB = {sea, loop}, titlesB(tl), soundsB(tl). 장면은 y 290~1240 안의 그림·계기·칩·큰 숫자만 그린다
// (바탕·머리글·자막·진행 막대·질감 층은 scenes.mjs 의 overlays 와 render.mjs).
// 같은 시계: 모든 사건 시각은 sched(tl) 이 타임라인의 문장·낱말(tts 표기) 시각에서 한 번 계산하고, 화면과 소리(soundsB)가 같은 표를 읽는다.
// 시뮬레이션(micro.mjs)도 sched 안에서 한 번만 계산해 둔다 — 장면 함수는 t 만의 함수다.
// 빛나는 것: sea 의 힘 화살표(판 안), loop 의 전구 필라멘트·빛살(circuit.mjs 가 그림). 전자·원자·자전거·글자·계기는 무광.
//
// 단순화(README 로 옮길 것):
//  - sea 의 확대 판: 원자 간격 0.256 nm = 96 px, 전자의 제멋대로 운동은 약 2000조 배 느리게(가장 빠른 전자 300 px/s).
//    2차원 격자(실제 구리는 3차원 면심입방), 전자끼리의 충돌·양자 효과 없음(원자에 튕기는 고전 당구 모형).
//  - s08 의 밀려가는 빠르기는 제멋대로 운동의 10¹¹분의 1 이 아니라 그 약 1/5(평균 약 55 px/s)로 크게 과장(칩이 말한다).
//  - s06 의 '원자에 붙어 있던 전자가 떨어져 나오는' 그림은 자유 전자가 생기는 까닭을 보이는 도식이다(실제로는 늘 떨어져 있다).
//  - loop 의 "전구로 들어간 전자 / 나온 전자" 수는 화면의 점(고리 둘레 약 490개)을 센 값이다.
import {
  PAL, CORE, so, fadeIn, fadeOut, win, unlitRect, uText, tag, chip, bigNumber, panel,
  rgba, mix, clamp, lerp, smooth, line, circle, rect, withAlpha, lit, tracerRing,
} from './kit.mjs';
import * as C from './circuit.mjs';
import * as M from './micro.mjs';
import {drawBike, BIKE} from './bike.mjs';

const CHIP = [540, 318], BIG_Y = 372, SMALL_Y = 414;   // PLAN 의 392·446 은 판(y 430~)과 겹쳐 조금 올렸다
const RULER = {x0: 130, y: 1170, nm: 2};             // 글자 아래 끝 약 y 1228(자막 띠 1236 위)
const ACCEL = 325;                                      // s08 의 오른쪽 가속(px/s²) — 판이 닫히기 시작할 때 약 355 px(자의 2 nm 끝 = 375 px 안쪽). 380 이면 닫히기 전에 자 밖으로 나갔다(2026-12-07 정지화면 점검)

// =====================================================================================================
// 같은 시계
// =====================================================================================================
const CACHE = new WeakMap();
const warned = new Set();
function wordAt(tl, sid, word, frac = 0.5) {
  try { return tl.wordStart(sid, word); } catch {
    const key = sid + ':' + word;
    if (!warned.has(key)) { warned.add(key); console.warn(`[scenes_b] 낱말 '${word}' 을 ${sid} 에서 찾지 못함 — 문장의 ${Math.round(frac * 100)}% 자리로 대신`); }
    const s = tl.sentence(sid); return lerp(s.start, s.end, frac);
  }
}

export function sched(tl) {
  if (CACHE.has(tl)) return CACHE.get(tl);
  const S = id => tl.sentence(id), w = (id, word, f) => wordAt(tl, id, word, f), sc = id => tl.scene(id);
  // ---------------- sea ----------------
  const e = {start: sc('sea').start, end: sc('sea').end};
  for (const id of ['s05', 's06', 's07', 's08']) e[id] = S(id);
  {
    e.open0 = e.start; e.open1 = e.start + 1.0;                        // 추적 전자 자리의 작은 원 → 판
    e.wipe0 = Math.max(e.open1 + 0.4, w('s05', '빈', 0.4)); e.wipe1 = e.wipe0 + 1.0;   // 통념의 빈 길 → 원자·전자가 왼쪽부터 채움
    e.chaos = Math.max(e.wipe1 - 0.2, w('s05', '꽉', 0.85));            // 제멋대로 운동 시작(토막 A)
    e.att0 = w('s06', '원자마다', 0.1); e.att1 = e.att0 + 0.5;            // 전자들이 제 원자 곁에 붙음
    e.rel0 = Math.max(e.att1 + 0.3, w('s06', '내놓아', 0.45)); e.relD = 1.0;   // 차례로 떨어져 나옴(짝마다 지연 0~1초, 토막 B)
    e.num6 = e.s06.start + 0.2; e.tagAtom = w('s06', '구리', 0.05); e.tagE = w('s06', '전자를', 0.2);
    e.num7 = w('s07', '초속', 0.3); e.mean = e.s07.start + 0.3; e.tagMean = w('s07', '무리', 0.7);
    e.sw = w('s08', '이으면', 0.1);                                      // 미니맵 스위치 닫힘(틱)
    e.arr0 = e.sw + 0.15; e.arr1 = e.arr0 + 0.6;                          // 힘 화살표가 왼쪽에서 오른쪽으로 번짐
    e.field = e.arr0 + 0.2;                                               // 힘이 켜짐(가속 0.8초에 걸쳐 오름)
    e.num8 = w('s08', '한 시간에', 0.6);
    e.close0 = e.end - 0.9; e.close1 = e.end;                             // 판이 닫히고 고리가 돌아옴
  }
  // 토막 A: '꽉' ~ 붙기 끝, 토막 B: 떨어져 나옴 ~ 장면 끝(힘은 e.field 부터)
  const order = M.ELECTRONS.map((el, j) => j).filter(j => M.ELECTRONS[j].primary).sort((a, b) => M.ELECTRONS[a].x - M.ELECTRONS[b].x);
  const delay = new Map(order.map((j, k) => [j, (k / (order.length - 1)) * e.relD]));
  e.simA = M.simulate({t0: e.chaos, t1: e.att1 + 0.1, seed: 3});
  e.simB = M.simulate({t0: e.rel0, t1: e.end + 0.1, release: j => delay.get(j) ?? 0, fieldOn: e.field,
    accel: t => ACCEL * smooth((t - e.field) / 0.8), seed: 5});
  e.relTicks = [0, 0.25, 0.5, 0.75, 1.0].map(q => e.rel0 + q * e.relD);
  // ---------------- loop ----------------
  const L = {start: sc('loop').start, end: sc('loop').end, s16: S('s16'), s17: S('s17')};
  {
    L.go = w('s16', '밟으면', 0.15);                                    // 페달·체인·뒷바퀴·회로가 같은 프레임에 움직이기 시작
    L.tPedal = w('s16', '페달을', 0.1); L.tWheel = w('s16', '뒷바퀴는', 0.3); L.tChain = w('s16', '체인', 0.6);
    L.bikeOut0 = L.s17.start; L.bikeOut1 = L.s17.start + 0.5;
    L.fast = L.s17.start + 0.1;                                           // 1초에 12시간
    L.tRays = w('s17', '에너지입니다', 0.85);
    L.tBack = w('s17', '되돌아오고', 0.4);
    // 무리의 변위(shift) 표: 697 → 2460(한 바퀴). 63 px/s(3시간/초) → 253 px/s(12시간/초), 끝에서 부드럽게 멈춤.
    const dt = 1 / 240, n = Math.ceil((L.end - L.start) / dt) + 2, sh = new Float64Array(n);
    let x = 697, v = 0; L.done = null;
    for (let i = 0; i < n; i++) {
      const t = L.start + i * dt;
      let target = t < L.go ? 0 : t < L.fast ? 63 * smooth((t - L.go) / 0.25) : lerp(63, 253, smooth((t - L.fast) / 0.4));
      const rem = 2460 - x; target = Math.min(target, Math.sqrt(Math.max(0, 2 * 500 * rem)));
      v = target; sh[i] = x; x = Math.min(2460, x + v * dt);
      if (L.done == null && x >= 2459.5) L.done = t;
    }
    L.sh = sh; L.dt = dt;
  }
  const R = {e, L};
  CACHE.set(tl, R);
  return R;
}
function loopShift(L, t) {
  const f = clamp((t - L.start) / L.dt, 0, L.sh.length - 1.001), i = Math.floor(f);
  return lerp(L.sh[i], L.sh[i + 1], f - i);
}

// =====================================================================================================
// 작은 도구
// =====================================================================================================
/** 바탕 판이 있는 이름표(판 안의 격자 위에서도 읽히게) */
function btag(stage, s, ax, ay, lx, ly, a, o = {}) {
  if (a <= 0.01) return;
  const c = stage.ctx, size = o.size || 30, al = o.align || (lx >= ax ? 'left' : 'right');
  const wd = stage.measure(s, {size, weight: 700}) + 24, x0 = al === 'left' ? lx : al === 'right' ? lx - wd : lx - wd / 2;
  withAlpha(c, a, () => rect(c, x0 - 2, ly - size * 0.75, wd + 4, size * 1.5, 10, 'rgba(14,14,17,0.88)'));
  tag(stage, s, ax, ay, lx + (al === 'left' ? 2 : al === 'right' ? -2 : 0), ly, {alpha: a, size, align: al, color: o.color});
}
/** 바뀌는 칩: list = [[시각, 글], …] 0.3초에 걸쳐 넘김 */
function chipList(stage, t, list, a = 1) {
  let k = -1; for (let i = 0; i < list.length; i++) if (t >= list[i][0]) k = i;
  if (k < 0) return;
  const q = smooth((t - list[k][0]) / 0.3);
  if (k > 0 && q < 1) chip(stage, list[k - 1][1], CHIP[0], CHIP[1], {alpha: a * (1 - q)});
  chip(stage, list[k][1], CHIP[0], CHIP[1], {alpha: a * (k > 0 ? q : 1)});
}
const wrapD = d => { const P = M.PER; return ((d % P) + P * 1.5) % P - P / 2; };

// =====================================================================================================
// sea — s05~s08
// =====================================================================================================
function seaElectronPos(e, j, t) {
  const el = M.ELECTRONS[j];
  if (t < e.chaos) return {x: el.x, y: el.y};
  if (t < e.att0) return M.posAt(e.simA, j, t);
  if (t < e.att1) {
    const p = M.posAt(e.simA, j, t), h = smooth((t - e.att0) / 0.5);
    return {x: M.wrapX(el.x + (1 - h) * wrapD(p.x - el.x)), y: el.y + (1 - h) * (p.y - el.y)};
  }
  if (t < e.rel0) {   // 제 원자 곁에 붙어 조금 떤다
    const ph = j * 1.7;
    return {x: el.x + 1.6 * Math.sin(t * 9 + ph), y: el.y + 1.6 * Math.sin(t * 11 + ph * 1.3)};
  }
  return M.posAt(e.simB, j, t);
}
// 힘 화살표 자리(원자 줄 사이, 3줄 × 2~3개)
const ARROWS = [];
for (const [k, xs] of [[1, [215, 505, 795]], [3, [360, 650]], [5, [215, 505, 795]]]) for (const x of xs) ARROWS.push([x, M.CY + (k - 3) * M.DY]);
function forceArrow(c, x, y, len = 58) {
  const a = [x - len / 2, y], b = [x + len / 2, y], h1 = [b[0] - 14, y - 10], h2 = [b[0] - 14, y + 10];
  for (const [col, wd] of [[PAL.warm, 5], [CORE(PAL.warm), 2]]) { line(c, [a, b], col, wd); line(c, [h1, b, h2], col, wd); }
}

function sea(stage, t, p, ctx) {
  const {e} = sched(ctx.tl), c = stage.ctx;
  const swK = smooth((t - e.sw) / 0.15), bulb = t < e.sw + 0.12 ? 0 : 1;
  // 판이 열린 정도(0 = 추적 전자 자리의 작은 원, 1 = 판)
  const open = t < e.close0 ? smooth((t - e.open0) / (e.open1 - e.open0)) : 1 - smooth((t - e.close0) / (e.close1 - e.close0));
  // 뒤의 고리: 열리는 동안 사라지고(다 열리면 0 — 회로는 판 안의 미니맵이 맡는다) 닫히며 돌아온다
  C.drawCircuit(stage, {t, sw: swK, bulb, shift: 0, alpha: 1 - open, labels: null});
  if (open <= 0.005) { chip(stage, '실제 빠르기', CHIP[0], CHIP[1]); return; }

  // 판 상자(작은 원 → 판)
  const tr = C.tracerXY(0, C.LOOP, t), P = M.PANEL, ee = open;
  const box = {x: lerp(tr.x - 22, P.x, ee), y: lerp(tr.y - 22, P.y, ee), w: lerp(44, P.w, ee), h: lerp(44, P.h, ee), r: lerp(22, P.r, ee)};
  const ca = smooth((open - 0.55) / 0.45);
  const tp = seaElectronPos(e, M.TRACER, t);           // 판 안 내용의 알파(판이 거의 열렸을 때부터)
  M.drawPanelBase(c, 1, box);
  unlitRect(stage, box.x, box.y, box.w, box.h, 1);     // 판 뒤의 켜진 전구가 빛 지도에 남지 않게
  c.save(); M.panelPath(c, box); c.clip();
  withAlpha(c, ca, () => {
    // 통념의 빈 길(s05 앞부분) → 점선 윤곽으로 물러남
    const road = 1 - smooth((t - e.wipe0) / 0.6), ghost = win(t, e.wipe0 + 0.2, e.s05.end, 0.5);
    const ry0 = M.CY - 110, ry1 = M.CY + 110;
    if (road > 0.01) withAlpha(c, road, () => {
      c.fillStyle = mix(PAL.plate, PAL.grey, 0.4); c.fillRect(P.x, ry0, P.w, ry1 - ry0);
      line(c, [[P.x, M.CY], [P.x + P.w, M.CY]], 'rgba(255,255,255,0.5)', 4, {dash: [34, 26]});
      for (const k of [0, 1]) {
        const x = P.x + ((t - e.start) * 160 + k * 430) % (P.w + 60) - 30;
        circle(c, x, M.CY + (k ? 50 : -50), 15, PAL.grey); circle(c, x - 3, M.CY + (k ? 47 : -53), 10, mix(PAL.grey, '#FFFFFF', 0.15));
      }
    });
    if (ghost > 0.01) withAlpha(c, ghost * 0.6, () => {
      line(c, [[P.x, ry0], [P.x + P.w, ry0]], PAL.grey, 3, {dash: [12, 10]}); line(c, [[P.x, ry1], [P.x + P.w, ry1]], PAL.grey, 3, {dash: [12, 10]});
    });
    // 원자와 전자(왼쪽에서 오른쪽으로 채움)
    const wipe = t < e.wipe0 ? -100 : lerp(P.x - 60, P.x + P.w + 80, smooth((t - e.wipe0) / (e.wipe1 - e.wipe0)));
    M.drawAtoms(c, {wipe});
    // 처음 자리(점선) · 평균 위치 표식(판 안 세로 점선)
    const mA = fadeIn(t, e.mean, 0.4) * (1 - smooth((t - e.close0) / 0.3)), md = t >= e.rel0 ? M.meanDisp(e.simB, t) : 0;   // 판이 닫히기 시작하면 표식은 걷힌다
    const ghostA = fadeIn(t, e.field + 0.6, 0.5);
    // 지나온 길(s07 부터, 최근 2.5초 · s08 은 4초)
    const trA = fadeIn(t, e.s07.start, 0.4);
    if (trA > 0.01) M.drawTrail(c, M.trail(e.simB, M.TRACER, t, t > e.field ? 4 : 2.5), trA);
    M.drawElectronsAt(c, j => seaElectronPos(e, j, t), {wipe});
    if (t > e.wipe1 - 0.3) for (const x of M.copiesX(tp.x, 14)) tracerRing(c, x, tp.y, 13, fadeIn(t, e.wipe1 - 0.3, 0.4) * M.edgeFade(x));
    if (ghostA > 0.01) withAlpha(c, ghostA, () => line(c, [[M.CX, P.y + 40], [M.CX, P.y + P.h - 40]], rgba(PAL.cool, 0.6), 2, {dash: [8, 10]}));
    if (mA > 0.01) withAlpha(c, mA, () => line(c, [[M.CX + md, P.y + 40], [M.CX + md, P.y + P.h - 40]], rgba(PAL.coolHi, 0.85), 3, {dash: [12, 9]}));
  });
  c.restore();
  // 힘 화살표(lit) — 왼쪽에서 오른쪽으로 번져 나타남
  const arrA = ca * fadeIn(t, e.arr0, 0.05) * (1 - smooth((t - e.close0) / 0.4));
  if (arrA > 0.01) {
    const sweep = lerp(P.x - 40, P.x + P.w + 60, smooth((t - e.arr0) / (e.arr1 - e.arr0)));
    lit(stage, cc => { for (const [x, y] of ARROWS) { const q = clamp((sweep - x) / 80); if (q > 0.01) { cc.save(); cc.globalAlpha *= arrA * q; forceArrow(cc, x, y); cc.restore(); } } });
  }
  M.drawPanelRim(c, 1, box);
  // 미니맵(어디를 보는지) — 판 왼쪽 위 안
  withAlpha(c, ca, () => rect(c, 96, 471, 158, 146, 12, 'rgba(14,14,17,0.96)'));
  C.miniMap(stage, 100, 475, 150, {sw: swK, bulb, mark: 14, alpha: ca});

  // 판 밖: 자와 평균 위치 표식
  const mA = ca * fadeIn(t, e.mean, 0.4) * (1 - smooth((t - e.close0) / 0.3)), md = t >= e.rel0 ? M.meanDisp(e.simB, t) : 0;
  M.drawRuler(stage, RULER.x0, RULER.y, RULER.nm, ca * fadeIn(t, e.s07.start - 0.2, 0.5));
  if (fadeIn(t, e.field + 0.6, 0.5) > 0.01) M.meanMarker(stage, M.CX, RULER.y, ca * fadeIn(t, e.field + 0.6, 0.5), {ghost: true});
  M.meanMarker(stage, M.CX + md, RULER.y, mA);

  // 이름표
  const atom = M.ATOMS.find(a => a.i === 6 && Math.abs(a.x - 673) < 30) || M.ATOMS[60];
  btag(stage, '구리 원자', atom.x, atom.y, 760, 1060, ca * win(t, e.tagAtom, e.s07.start, 0.35), {align: 'left'});
  btag(stage, '자유 전자', tp.x, tp.y, 300, 660, ca * win(t, e.tagE, e.s07.start, 0.35), {align: 'center', color: PAL.coolHi});
  btag(stage, '무리의 가운데', M.CX + md, M.PANEL.y + 120, M.CX + md + (md > 200 ? -60 : 60), M.PANEL.y + 120, ca * win(t, e.tagMean, e.field + 0.4, 0.35), {align: md > 200 ? 'right' : 'left', color: PAL.coolHi});

  // 읽을거리 줄: 칩 · 큰 숫자
  chipList(stage, t, [[e.start, '실제 빠르기'], [e.open1 - 0.3, '약 2000조 배 느리게'], [e.field, '밀려가는 빠르기는 크게 과장'], [e.close0 + 0.2, '실제 빠르기']]);
  const big = (s, sub, a, col) => { if (a > 0.01) { bigNumber(stage, s, 540, BIG_Y, {size: 44, alpha: a, color: col}); uText(stage, sub, 540, SMALL_Y, {size: 28, weight: 500, color: PAL.muted, align: 'center', alpha: a, ...so}); } };
  big('85,000,000,000,000,000,000,000개', '구리 1 cm³ 속의 자유 전자', win(t, e.num6, e.s07.start, 0.35), PAL.coolHi);
  big('초속 1,000 km 이상', '전자 대부분의 빠르기', win(t, e.num7, e.s08.start, 0.35), PAL.coolHi);
  big('한 시간에 약 8 cm', '전류 1 A · 지름 2 mm 구리선', win(t, e.num8, e.close0 + 0.3, 0.35), PAL.coolHi);
}

// =====================================================================================================
// loop — s16~s17
// =====================================================================================================
function loop(stage, t, p, ctx) {
  const {L} = sched(ctx.tl), c = stage.ctx, shift = loopShift(L, t);
  const rays = fadeIn(t, L.tRays, 0.4) * fadeOut(t, L.end - 0.5, 0.4);
  C.drawCircuit(stage, {t, sw: 1, bulb: 1, shift, labels: {bat: win(t, L.bikeOut1, L.end + 1, 0.4)}, rays});
  // 추적 전자가 전구·건전지 구간(빈 구간)을 지날 때도 표식이 보이게
  const tr = C.tracerXY(shift, C.LOOP, t), s = ((tr.s % 2460) + 2460) % 2460;
  if ((s > 697 && s < 813) || (s > 1880 && s < 2090)) tracerRing(c, tr.x, tr.y, 13, 0.9);

  // 자전거(s16)
  const bA = fadeIn(t, L.start, 0.4) * (1 - smooth((t - L.bikeOut0) / (L.bikeOut1 - L.bikeOut0)));
  const chainS = Math.max(0, shift - 697) * 60 / 63;
  if (bA > 0.01) {
    const B = drawBike(stage, {chainS, alpha: bA, mark: 1, markLink: 3});
    tag(stage, '페달 = 건전지', B.pedal[0], B.pedal[1], 300, 690, {alpha: bA * fadeIn(t, L.tPedal, 0.35), align: 'center'});
    tag(stage, '뒷바퀴 = 전구', BIKE.c2[0] + 60, BIKE.c2[1] - BIKE.wheel + 20, 620, 690, {alpha: bA * fadeIn(t, L.tWheel, 0.35), align: 'center'});
    tag(stage, '체인 = 전자', B.markXY[0], B.markXY[1], 455, 1075, {alpha: bA * fadeIn(t, L.tChain, 0.35), align: 'center', color: PAL.coolHi});
  }
  // 계기(s17): 들어간 전자 = 나온 전자, 건전지의 에너지
  const iA = fadeIn(t, L.bikeOut1 - 0.1, 0.4);
  if (iA > 0.01) {
    const n = Math.floor(Math.max(0, shift - 697) * 3 / 15), x0 = 320, x1 = 730;
    const b = panel(stage, x0, 690, x1 - x0, 300, '', iA);
    withAlpha(c, iA, () => {
      uText(stage, '전구로 들어간 전자', b.x0, 742, {size: 30, weight: 700, color: PAL.ink});
      uText(stage, `${n}개`, b.x1, 742, {role: 'display', size: 34, weight: 700, color: PAL.coolHi, align: 'right'});
      uText(stage, '전구에서 나온 전자', b.x0, 806, {size: 30, weight: 700, color: PAL.ink});
      uText(stage, `${n}개`, b.x1, 806, {role: 'display', size: 34, weight: 700, color: PAL.coolHi, align: 'right'});
      line(c, [[b.x0, 846], [b.x1, 846]], rgba(PAL.border, 0.9), 2);
      uText(stage, '건전지의 에너지', b.x0, 886, {size: 30, weight: 700, color: PAL.ink});
      const q = 1 - 0.35 * smooth((t - L.fast) / Math.max(0.5, (L.done ?? L.end) - L.fast));
      rect(c, b.x0, 916, b.x1 - b.x0, 30, 8, 'rgba(255,255,255,0.06)', rgba(PAL.border, 0.9), 2);
      rect(c, b.x0 + 3, 919, (b.x1 - b.x0 - 6) * q, 24, 6, mix(PAL.warm, PAL.plate, 0.35));
    });
  }
  chipList(stage, t, [[L.start, '빨리 감기 · 1초에 3시간'], [L.fast, '빨리 감기 · 1초에 12시간']]);
}

export const scenesB = {sea, loop};

// =====================================================================================================
// 머리글
// =====================================================================================================
export function titlesB(tl) {
  const {e, L} = sched(tl);
  const K = '구리 전선 속 · 확대';
  return {
    sea: [[e.start, K, '전선은 처음부터 전자로 꽉 차 있다'], [e.s06.start, K, '구리 원자마다 전자 하나'],
      [e.s07.start, K, '빠르지만 무리 전체는 제자리'], [e.s08.start, K, '건전지를 이으면 무리가 밀려간다']],
    loop: [[L.start, '비유 · 자전거 체인', '페달을 밟으면 뒷바퀴는 바로 돈다'], [L.s17.start, '한 바퀴', '전자는 돌아오고 에너지만 나간다']],
  };
}

// =====================================================================================================
// 소리(PLAN 6절) — 화면의 사건과 같은 시각(sched). 기본음 700 Hz 아래.
// =====================================================================================================
export function soundsB(tl) {
  const {e, L} = sched(tl), E = [];
  const r3 = v => Math.round(v * 1000) / 1000;
  const ev = (id, at, kind, params, means) => { if (Number.isFinite(at) && at >= 0 && at < tl.duration) E.push({id, at: r3(at), kind, params, means}); };
  // sea
  ev('b_open', e.open0, 'whoosh', {dur: 0.9, f_start: 180, f_end: 620, gain_db: -31}, '확대 판이 열림');
  ev('b_bed', e.chaos, 'env_noise', {points: [[0, 0], [0.6, 0.35], [r3(e.close0 - e.chaos - 0.6), 0.35], [r3(e.close0 - e.chaos), 0]], low: 140, high: 600, gain_db: -36},
    '전자들의 제멋대로 운동(낮은 잡음 바탕)');
  ev('b_attach', e.att0 + 0.1, 'tone', {freq: 196, dur: 0.4, attack: 0.02, release: 0.3, gain_db: -33}, '전자들이 제 원자 곁에 붙음');
  e.relTicks.forEach((tt, k) => ev(`b_free${k + 1}`, tt, 'tick', {freq: 560 - k * 30, decay: 0.05, gain_db: -31}, '전자가 원자에서 떨어져 나옴'));
  ev('b_switch', e.sw, 'tick', {freq: 520, decay: 0.06, gain_db: -26}, '미니맵의 스위치 닫힘');
  {
    const d = e.close0 - e.field;
    ev('b_drift', e.field, 'chirp', {points: [[0, 120, 0], [0.6, 125, 0.4], [r3(d - 0.4), 190, 0.45], [r3(d), 195, 0]], harmonics: [1, 0.3], gain_db: -32},
      '무리가 한쪽으로 밀려감(천천히 오르는 음)');
  }
  ev('b_close', e.close0, 'whoosh', {dur: 0.8, f_start: 600, f_end: 200, gain_db: -33}, '판이 닫히고 고리가 돌아옴');
  // loop
  {
    const t0 = L.go, t1 = L.bikeOut0, iv = 2 * 12.7 / 60;   // 체인 마디 둘마다 한 번(60 px/s)
    const n = Math.floor((t1 - t0) / iv);
    if (n > 0) ev('b_chain', t0, 'tick', {freq: 420, decay: 0.03, gain_db: -37, repeat: n, interval: r3(iv)}, '체인이 돎(마디 둘마다)');
  }
  ev('b_pedal', L.go, 'tick', {freq: 330, decay: 0.06, gain_db: -30}, '페달을 밟음(페달·체인·뒷바퀴가 같은 프레임에)');
  ev('b_hum', L.fast, 'tone', {freq: 110, dur: r3(Math.max(1, (L.done ?? L.end) - L.fast)), attack: 0.4, release: 0.5, sustain: 1, harmonics: [1, 0.2], gain_db: -38},
    '전구가 켜진 채 무리가 빨리 돎(낮은 지속음)');
  if (L.done != null) ev('b_lap', L.done, 'tone', {freq: 330, dur: 0.7, attack: 0.01, release: 0.6, harmonics: [1, 0.3], gain_db: -28}, '추적 표식이 한 바퀴를 마침');
  return E;
}
