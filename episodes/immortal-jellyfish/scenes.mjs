// 110 불멸의 해파리 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 다 자란 해파리가 줄고(촉수 흡수) 가라앉아 덩어리가 되고,
// 덩어리에서 뿌리줄기가 뻗어 폴립이 솟고, 폴립의 싹에서 어린 해파리가 떨어져 나와 다시 자란다.
// 무대는 모두 three.js(world3d.mjs): 해파리·폴립·플라눌라·덩어리·병·배·물고기·세포·유전자 토막. 2D 는 글·이름표·화살표·숫자만.
// 색(2026-12-15 사용자 "알록달록 예쁘게"): 갓·촉수·폴립을 여러 색으로 칠한 그림이다 — 실제 몸은 거의 투명하고 소화 기관만 붉다
// (origin 에 '색은 그림용' 이름표). 빛나는 것은 햇빛 줄기(glowMat)뿐이다. 해파리는 스스로 빛나지 않는다.
// 시간 배율: 되돌아가기(덩어리 → 폴립)는 실제로 하루에서 하루 반 걸린다 — hook·reverse·close 에 '실제보다 빠르게'를 적는다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {THREE} from '../../pipeline/render/three3d.mjs';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, arrow, ring} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => smooth((t - a) / d) * (1 - smooth((t - b) / d));
const swim = t => Math.max(0, Math.sin(t * 2.6)) ** 2;     // 갓을 오므리는 박자(헤엄)
const NOTE_Y = 1236;   // 쪽지는 바닥(1190)의 덩어리·뿌리줄기 아래, 두 줄 자막(1260~) 위
const bottomNote = (stage, s, a = 1) => K.note(stage, s, 540, NOTE_Y, {alpha: a});

/** 3D 한 번 그리기: 보일 묶음, 카메라 [yaw, pitch, pivot, zoom], 투명도. 바다 무대(env)는 늘 함께. */
function three(stage, t, names, cam, alpha = 1, rays = 1) {
  if (alpha <= 0.01) return;
  W.setEnv(t, {rays}); W.show('env', ...names); W.aim(...cam); W.draw(stage, {alpha});
}
const CAM = {hero: [-12, 8, [540, 900]], solo: [-14, 6, [540, 820]], ship: [-22, 16, [540, 900]], jar: [-10, 12, [540, 860]],
  ring: [-6, 7, [540, 900]], cells: [-14, 12, [540, 820]], genes: [-16, 10, [540, 880]], fish: [-8, 6, [540, 860]]};

/** 굽은 화살표(2D): 점 목록을 따라 선, 끝에 화살촉. */
function curve(c, pts, col, w = 5, a = 1) {
  if (a <= 0.01) return;
  withAlpha(c, a, () => { line(c, pts, col, w); const n = pts.length; arrow(c, pts[n - 2], pts[n - 1], col, w); });
}
const arcPts = (cx, cy, r, a0, a1, n = 24) => { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
const partial = (pts, q) => { const n = Math.max(2, Math.round(pts.length * clamp(q))); return pts.slice(0, n); };

// ---------------------------------------------------------------------------------------------------
// 주무대 한 컷(hero): 다 자란 해파리 → 줄고 가라앉아 덩어리 → 뿌리줄기·폴립 → 싹 → 어린 해파리가 올라가며 자람.
// st: {shrink, spread, grows[], bud, rise(0..1), alpha, R, ghost}
// ---------------------------------------------------------------------------------------------------
const HERO = {x: 540, y: 790, R: 200, floor: 1190};
function heroSet(t, st) {
  const {medusa, colony, young} = W.hero, s = clamp(st.shrink ?? 0), sp = clamp(st.spread ?? 0), al = st.alpha ?? 1;
  const cystY = HERO.floor - 0.42 * HERO.R * 0.98;
  const y = lerp(HERO.y, cystY, smooth((s - 0.15) / 0.75)) + (s < 0.05 ? Math.sin(t * 1.3) * 8 : 0);
  const gq = Math.max(0, ...(st.grows || [0]));   // 폴립이 솟는 만큼 덩어리는 줄어 사라진다(덩어리가 폴립이 됨)
  medusa.set({pos: W.V(HERO.x, y, 0), R: HERO.R * (1 - 0.55 * smooth(gq / 0.9)), pulse: s < 0.2 ? swim(t) * (1 - s * 5) : 0, t, shrink: s, alpha: al * (1 - smooth((gq - 0.45) / 0.45)),
    visible: !(st.hideAdult)});
  colony.set({c: W.V(HERO.x, HERO.floor, 0), span: 620, spread: sp, grows: st.grows || [0, 0, 0, 0, 0], buds: [0, st.bud ?? 0, 0, 0, 0], t, h: 190, alpha: al * (st.colonyAlpha ?? 1)});
  // 어린 해파리: 폴립 1 의 싹 자리에서 떨어져 나와 위로 — rise 0..1, 끝에서 주무대 크기·자리
  const r = clamp(st.rise ?? 0);
  const bud0 = W.V(HERO.x - 0.425 * 310 + 30, HERO.floor - 140, 0);
  const gh = st.ghost != null;   // reverse s14: 옛 모습(다 자란 해파리)을 위에 흐리게
  young.set({pos: gh ? W.V(HERO.x, 600, -80) : bud0.clone().lerp(W.V(HERO.x, HERO.y, 0), easeInOut(r)), R: gh ? 110 : lerp(16, HERO.R, easeInOut(r)), pulse: swim(t + 0.7), t, tent: 0.35 + 0.65 * r,
    alpha: al * (st.ghost ?? smooth(r / 0.08)), visible: r > 0.001 || st.ghost != null});
}
/** 되돌아가기 한 바퀴의 상태(시간표 [shrink, spread, grow, bud, rise] 는 hook·close 가 쓴다). */
function cycleState(t, T) {
  const g = prog(t, T.grow[0], T.grow[1]);
  return {shrink: prog(t, T.shrink[0], T.shrink[1]), spread: prog(t, T.spread[0], T.spread[1]),
    grows: [0, 1, 2, 3, 4].map(k => clamp(g * 1.6 - Math.abs(k - 2) * 0.25)), bud: prog(t, T.bud[0], T.bud[1]) * (1 - smooth((t - T.rise[0]) / 0.15)),
    rise: prog(t, T.rise[0], T.rise[1]), colonyAlpha: 1 - smooth((t - T.rise[1] + 0.5) / 0.5)};
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 큰 해파리(썸네일) → 줄고 가라앉아 덩어리 → 폴립 → 싹 → 어린 해파리가 올라가 처음 모습(4.4초)
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, p, ctx) {
  const pl = P(ctx);
  const T = {shrink: pl.hShrink, spread: pl.hSpread, grow: pl.hGrow, bud: pl.hBud, rise: pl.hRise};
  const st = t < pl.hRise[1] ? cycleState(t, T) : {shrink: 0, spread: 0, rise: 0};
  if (t >= pl.hRise[1]) st.hideAdult = false;
  heroSet(t, t >= pl.hRise[1] ? {} : {...st, hideAdult: t > pl.hRise[0] + 0.2});
  // 카메라가 가라앉는 덩어리를 따라 바닥으로 내려갔다가(0.1~1.2초), 어린 해파리가 오를 때 처음 자리로 돌아온다 — 첫 2초 화면 변화
  const k = prog(t, 0.1, 1.2) * (1 - prog(t, pl.hRise[0], pl.hRise[1]));
  three(stage, t, ['hero'], [-12 + 14 * k, 8 + 14 * k, [540, 900 + 170 * k], 1 + 0.35 * k]);
  bottomNote(stage, '실제로는 하루가 넘게 걸린다 — 빠르게 돌려 봄', win(t, 0.4, pl.hRise[1]));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// origin — s02 확대한 해파리(이름·크기·붉은 소화 기관) / s03 배가 싣는 바닷물에 섞여 세계로
function origin(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '이름', '투리톱시스 도르니이'], [pl.o3 - 0.2, '지중해에서 온 해파리', '배를 타고 세계로']]);
  const a1 = 1 - smooth((t - pl.o3 + 0.3) / 0.4), a2 = smooth((t - pl.o3 + 0.1) / 0.4);
  if (a1 > 0.01) {
    const m = W.solo.medusa, cx = 540, cy = 760, R = 210;
    m.set({pos: W.V(cx, cy + Math.sin(t * 1.2) * 10, 0), R, pulse: swim(t), t, spin: t * 8, clear: 0.6 * fadeA(t, pl.o2Clear, 0.8)});
    three(stage, t, ['solo'], CAM.solo, a1);
    // 크기 막대: 갓 지름 = 약 4.5 mm
    const qs = prog(t, pl.o2Name + 0.2, pl.o2Name + 0.9);
    const [lx] = W.project(W.V(cx - R, cy, 0)), [rx] = W.project(W.V(cx + R, cy, 0)), by = 540;
    if (qs > 0.01) withAlpha(c, a1 * qs, () => {
      line(c, [[lx, by], [lerp(lx, rx, qs), by]], PAL.warmHi, 4);
      line(c, [[lx, by - 12], [lx, by + 12]], PAL.warmHi, 4); line(c, [[rx, by - 12], [rx, by + 12]], PAL.warmHi, 4);
      K.uText(stage, '지름 약 4.5 mm', 540, by - 22, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
    });
    const [sx, sy] = W.project(W.V(cx, cy - 0.25 * R * 0.5, 0));
    K.tagBox(stage, '소화 기관(붉은색)', 820, 900, {alpha: a1 * fadeA(t, pl.o2Red), color: PAL.red});
    if (t > pl.o2Red) withAlpha(c, a1 * fadeA(t, pl.o2Red), () => line(c, [[715, 900], [sx + 40, sy]], PAL.red, 3));
    K.tagBox(stage, '실제 몸은 거의 투명 — 색은 그림용', 540, 1150, {alpha: a1 * fadeA(t, pl.o2Clear), size: 26});
  }
  if (a2 > 0.01) {
    const S = W.ship, q = prog(t, pl.o3Ship - 0.3, pl.o3World + 0.2), x = lerp(360, 700, q), bob = Math.sin(t * 1.6) * 4;
    S.g.position.copy(W.V(x, 960 + bob, 0)); S.g.scale.setScalar(1.0); S.g.rotation.set(0, 0, Math.sin(t * 1.3) * 0.02);
    S.sea.position.copy(W.V(540, 1000, -200));
    S.tiny.forEach((m, k) => m.set({pos: V3(0.55 + k * 0.45, -0.47 + Math.sin(t * 2 + k) * 0.06, 0.66), R: 15, pulse: swim(t + k), t, tent: 0.7,
      visible: t < pl.o3World + 0.3}));
    // 도착: 물탱크의 바닷물을 쏟으면 해파리가 다른 바다로
    const d = prog(t, pl.o3World, pl.o3World + 1.0);
    const tank = S.g.localToWorld(V3(1.0, -0.8, 0.64));
    S.flow.visible = d > 0.01 && d < 0.95; if (S.flow.visible) S.placeRod(S.flow, tank, tank.clone().add(V3(0.15, -1.1 * d, 0.1)), 0.12);
    [S.drops, S.drops2].forEach((m, k) => m.set({pos: tank.clone().add(V3(0.2 + k * 0.35, -0.5 - 1.1 * d + k * 0.2, 0.2 + k * 0.1)), R: 26, pulse: swim(t + k), t, tent: 0.8, visible: d > 0.05}));
    three(stage, t, ['ship'], CAM.ship, a2, 0.6);
    K.tagBox(stage, '지중해', 230, 1150, {alpha: a2 * fadeA(t, pl.o3Med), color: PAL.sky});
    K.tagBox(stage, '세계 여러 바다', 820, 1150, {alpha: a2 * fadeA(t, pl.o3World), color: PAL.sky});
    curve(c, [[330, 1150], [700, 1150]], PAL.cool, 4, a2 * fadeA(t, pl.o3World) * 0.9);
    const [tx, ty] = W.project(tank);
    K.tagBox(stage, '배가 싣는 바닷물(평형수)', clamp(tx, 300, 780), 650, {alpha: a2 * win(t, pl.o3Ship, pl.o3World + 0.2), size: 26});
    if (t > pl.o3Ship && t < pl.o3World + 0.6) withAlpha(c, a2 * win(t, pl.o3Ship, pl.o3World + 0.2), () => line(c, [[clamp(tx, 300, 780), 672], [tx, ty - 20]], PAL.muted, 2));
    K.note(stage, '평형수: 배가 균형을 잡으려고 싣는 바닷물', 540, NOTE_Y, {alpha: a2 * fadeA(t, pl.o3World + 0.4)});
  }
}

// history — 1980년대 이탈리아: 병 속 해파리 → 잊힘 → 바닥에 폴립만
function history(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, J = W.jar;
  K.headList(stage, t, [[0, '1980년대 이탈리아', '우연히 드러난 비밀'], [pl.h5 - 0.2, '1980년대 이탈리아', '병 속에 잊힌 해파리'], [pl.h5Later, '병 속에 잊힌 해파리', '나중에 보니 폴립만']]);
  const size = 170, cx = 540, cy = 930;
  J.set({c: W.V(cx, cy, 0), size});
  const gone = prog(t, pl.h5Later - 0.6, pl.h5Later + 0.6), grow = prog(t, pl.h5Later - 0.3, pl.h5Polyp + 0.3);
  J.meds.forEach((m, k) => { const a = t * 0.5 + k * 2.1;
    m.set({pos: W.V(cx + Math.cos(a) * 70, cy - 40 + Math.sin(t * 0.8 + k) * 50 + k * 30, Math.sin(a) * 60), R: 50, pulse: swim(t + k * 0.6), t, shrink: gone * 0.9,
      alpha: 1 - smooth((gone - 0.5) / 0.5), visible: gone < 0.999}); });
  J.col.set({c: W.V(cx, cy + 1.6 * size / 150 * 100 - 4, 0), span: 230, spread: grow, grows: [grow, grow, grow], t, h: 150, w: 0.9});
  three(stage, t, ['jar'], CAM.jar);
  K.bigNumber(stage, '1980년대', 540, 540, {alpha: win(t, pl.h4Year, pl.h5 - 0.3), size: 72, sub: '이탈리아의 한 실험실'});
  // 시간이 흐름(잊힌 동안): 병 옆의 작은 시계 바늘
  const fq = win(t, pl.h5Forgot, pl.h5Later + 0.8);
  if (fq > 0.01) withAlpha(c, fq, () => { const x = 860, y = 640; ring(c, x, y, 44, PAL.muted, 4); const a = (t - pl.h5Forgot) * 5;
    line(c, [[x, y], [x + Math.cos(a) * 32, y + Math.sin(a) * 32]], PAL.warmHi, 4); line(c, [[x, y], [x + Math.cos(a / 12) * 22, y + Math.sin(a / 12) * 22]], PAL.ink, 5);
    K.uText(stage, '잊힌 사이', x, y + 80, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so}); });
  K.tagBox(stage, '폴립(바닥에 붙어 사는 어린 모습)', 540, 1150, {alpha: fadeA(t, pl.h5Polyp), color: PAL.coral, size: 28});
}

// essence — 다 자란 몸 → 세포가 바뀜 → 어린 몸: 주무대에서 줄어 덩어리, 덩어리 → 폴립
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '불멸의 해파리의 비밀', '세포가 바뀌어 다시 어린 몸으로']]);
  const T = {shrink: [pl.e6Cell - 0.4, pl.e6Change + 0.2], spread: [pl.e6Change + 0.2, pl.e6Young + 0.4], grow: [pl.e6Young - 0.2, pl.e6Young + 1.4], bud: [99, 99], rise: [99, 100]};
  const st = cycleState(t, T); st.colonyAlpha = 1;
  heroSet(t, st);
  three(stage, t, ['hero'], CAM.hero);
  // 세 단계 이름표(같은 줄): 다 자란 몸 → 세포가 바뀜 → 어린 몸
  const xs = [220, 540, 860], lab = ['다 자란 몸', '세포가 바뀜', '어린 몸(폴립)'], at = [pl.e6, pl.e6Change, pl.e6Young], cols = [PAL.pink, PAL.violet, PAL.coral];
  lab.forEach((s, i) => { const a = fadeA(t, at[i]); K.tagBox(stage, s, xs[i], 520, {alpha: a, color: cols[i], size: 30});
    if (i) curve(c, [[xs[i - 1] + 105, 520], [xs[i] - 115, 520]], PAL.warm, 4, a); });
}

// cycle — 보통 해파리의 일생: 플라눌라 → 폴립 → 폴립 무리 → 싹 → 어린 해파리 → 다 자란 해파리 → 알·정자 → (보통은 끝)
const ST = {plan: [230, 880], polyp: [540, 1190], young: [850, 880], adult: [540, 640]};
function cycle(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, Rg = W.ring;
  K.headList(stage, t, [[0, '보통 해파리의 일생', '플라눌라에서 시작'], [pl.c8 - 0.2, '보통 해파리의 일생', '폴립이 되어 무리를 이룸'],
    [pl.c9 - 0.2, '보통 해파리의 일생', '싹에서 어린 해파리로'], [pl.c10 - 0.2, '보통 해파리의 일생', '알과 정자를 낸 뒤 대부분 끝']]);
  // 다 자란 해파리(위): s07 동안 알·정자의 출처로 흐리게, s09 끝에 어린 해파리가 커서 그 자리로, s10 에 알·정자 → 흐려짐
  const settle = prog(t, pl.c8Floor - 0.8, pl.c8Polyp), off = prog(t, pl.c9Off, pl.c9Swim + 1.2), die = prog(t, pl.c10Die, pl.c10End + 0.6);
  const adultA = t < pl.c9Off ? 0.35 * (1 - smooth((t - pl.c7Plan) / 0.6)) : 0;
  const grown = clamp((t - pl.c9Swim - 1.2) / 0.5);
  Rg.adult.set({pos: W.V(ST.adult[0], ST.adult[1] + die * 120, 0), R: 105, pulse: swim(t) * (1 - die), t, alpha: Math.max(adultA, grown) * (1 - 0.75 * die), tilt: die * 25,
    visible: adultA > 0.01 || grown > 0.01});
  Rg.gametes.set({src: W.V(ST.adult[0], ST.adult[1] + 40, 0), q: t < pl.c7Plan ? prog(t, pl.c7Egg - 0.3, pl.c7Plan) : prog(t, pl.release[0], pl.release[1]), r: 230,
    alpha: t < pl.c8 || t > pl.c10Release - 0.1 ? 1 : 0});
  // 플라눌라: 왼쪽에 생겨 헤엄치다 바닥으로 내려가 붙는다
  const pq = fadeA(t, pl.c7Plan - 0.2), pos = W.V(lerp(ST.plan[0], ST.polyp[0] - 40, settle), lerp(ST.plan[1], ST.polyp[1] - 22, settle) + Math.sin(t * 2) * 10 * (1 - settle), 0);
  Rg.planula.set({pos, size: 46, rz: lerp(0.6 + Math.sin(t * 2.4) * 0.3, Math.PI / 2, settle), ry: t * 0.8 * (1 - settle), alpha: pq * (1 - smooth((t - pl.c8Polyp) / 0.4))});
  // 폴립 무리: '폴립이'부터 한 폴립, '가지를'부터 뿌리줄기가 뻗고, '무리를'에 셋
  const g0 = prog(t, pl.c8Polyp - 0.2, pl.c8Polyp + 0.9), spread = prog(t, pl.c8Branch, pl.c8Colony + 0.4), g1 = prog(t, pl.c8Branch + 0.3, pl.c8Colony + 0.8);
  const bud = prog(t, pl.c9Bud - 0.3, pl.c9Off) * (1 - smooth((t - pl.c9Off) / 0.1));
  Rg.colony.set({c: W.V(ST.polyp[0], ST.polyp[1], 0), span: 380, spread: Math.max(0.05, spread), grows: [g1, g0, g1], buds: [0, 0, bud], t, h: 150, alpha: fadeA(t, pl.c8Polyp - 0.3)});
  // 어린 해파리: 오른쪽 폴립의 싹에서 떨어져 오른쪽으로 → 헤엄치며 커서 위(다 자란 자리)로
  const y0 = W.V(ST.polyp[0] + 160, ST.polyp[1] - 120, 0), y1 = W.V(ST.young[0], ST.young[1], 0), y2 = W.V(ST.adult[0], ST.adult[1], 0);
  const up = prog(t, pl.c9Swim, pl.c9Swim + 1.2), pos2 = up > 0 ? y1.clone().lerp(y2, up) : y0.clone().lerp(y1, off);
  Rg.young.set({pos: pos2, R: lerp(lerp(14, 55, off), 105, up), pulse: swim(t + 0.4), t, tent: 0.5 + 0.5 * off, alpha: 1 - grown, visible: t > pl.c9Off - 0.05 && grown < 1});
  Rg.cyst.set({pos: W.V(0, 0, 0), visible: false});
  three(stage, t, ['ring'], CAM.ring);
  // 고리 화살표(2D, 시계 방향): 위 → 왼쪽 → 아래 → 오른쪽 → 위
  const cx = 540, cy = 900, rr = 300, A = Math.PI;
  const arcs = [[-A / 2 - 0.25, -A + 0.25, pl.c7Egg], [A + 0.35, A / 2 + 0.3, pl.c8Floor - 0.6], [A / 2 - 0.3, 0.35, pl.c9Off], [-0.3, -A / 2 + 0.3, pl.c9Swim + 0.3]];
  arcs.forEach(([a0, a1, at]) => curve(c, partial(arcPts(cx, cy, rr, a0, a1), prog(t, at, at + 0.8)), PAL.muted, 4, fadeA(t, at) * 0.85));
  K.tagBox(stage, '플라눌라(애벌레)', 230, 760, {alpha: win(t, pl.c7Plan, pl.c8Polyp + 0.4), color: PAL.lime, size: 28});
  K.tagBox(stage, '폴립 무리', 540, 1135 - 230, {alpha: fadeA(t, pl.c8Colony) * (1 - smooth((t - pl.c9Bud) / 0.3)), color: PAL.coral, size: 28});
  K.tagBox(stage, '싹', 830, 1060, {alpha: win(t, pl.c9Bud, pl.c9Off + 0.5), color: PAL.pink, size: 28});
  K.tagBox(stage, '어린 해파리', 850, 760, {alpha: win(t, pl.c9Off + 0.3, pl.c9Swim + 0.6), color: PAL.pink, size: 28});
  K.tagBox(stage, '다 자란 해파리', 540, 470, {alpha: fadeA(t, pl.c9Swim + 1.2) * (1 - smooth((t - pl.c10Release) / 0.3)), color: PAL.lilac, size: 28});
  K.tagBox(stage, '알과 정자', 830, 560, {alpha: win(t, pl.c10Release, pl.c10Die + 0.2), color: PAL.gold, size: 28});
  K.tagBox(stage, '보통은 여기서 생을 마침', 540, 470, {alpha: fadeA(t, pl.c10Die), color: PAL.grey, size: 30});
}

// reverse — 다치거나 굶주리면: 줄고 촉수 흡수 → 가라앉아 덩어리 → 뿌리줄기 → 새 폴립(24~36시간) → 고리를 거꾸로
function reverse(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '불멸의 해파리', '다치거나 굶주리면'], [pl.r12 - 0.2, '되돌아가기 1', '줄고, 가라앉아 덩어리로'],
    [pl.r13 - 0.2, '되돌아가기 2', '덩어리에서 새 폴립'], [pl.r14 - 0.2, '거꾸로 간 일생', '다 자란 해파리 → 폴립']]);
  const g = prog(t, pl.rGrow[0], pl.rGrow[1]);
  const st = {shrink: prog(t, pl.rShrink[0], pl.rShrink[1]), spread: prog(t, pl.rSpread[0], pl.rSpread[1]), grows: [0, 1, 2, 3, 4].map(k => clamp(g * 1.6 - Math.abs(k - 2) * 0.25)), colonyAlpha: 1};
  // s14: 다 자란 해파리의 옛 모습을 흐리게 위에 두고, 화살표가 위에서 폴립으로 내려온다
  const ghost = win(t, pl.r14 - 0.2, ctx.scene.end + 1) * 0.3;
  if (ghost > 0.01) { st.rise = 1; st.ghost = ghost; }
  heroSet(t, st);
  three(stage, t, ['hero'], CAM.hero);
  K.tagBox(stage, '몸을 다침', 300, 560, {alpha: win(t, pl.r11Hurt, pl.r12 + 0.3), color: PAL.red, size: 30});
  K.tagBox(stage, '오래 굶주림', 780, 560, {alpha: win(t, pl.r11Hunger, pl.r12 + 0.3), color: PAL.gold, size: 30});
  K.tagBox(stage, '촉수가 몸속으로 흡수', 790, 900, {alpha: win(t, pl.r12Tent, pl.r12Ball + 0.6), color: PAL.lilac, size: 26});
  K.tagBox(stage, '둥근 덩어리', 790, 1060, {alpha: win(t, pl.r12Ball, pl.r13Root + 0.6), color: PAL.violet, size: 28});
  K.tagBox(stage, '뿌리줄기', 230, 1060, {alpha: win(t, pl.r13Root + 0.3, pl.r14), color: PAL.rose, size: 28});
  K.tagBox(stage, '새 폴립', 540, 860, {alpha: win(t, pl.r13Polyp + 0.3, pl.r14 - 0.2), color: PAL.coral, size: 30});
  K.bigNumber(stage, '24~36시간', 540, 560, {alpha: win(t, pl.r13Day, pl.r14 - 0.2), size: 66, sub: '하루에서 하루 반'});
  const back = prog(t, pl.r14Back - 0.3, pl.r14Back + 0.6);
  curve(c, partial([[660, 640], [760, 760], [760, 900], [660, 1010]], back), PAL.warm, 7, fadeA(t, pl.r14 - 0.1));
  K.tagBox(stage, '거꾸로', 830, 820, {alpha: fadeA(t, pl.r14Back), color: PAL.warm, size: 32});
  bottomNote(stage, '실제보다 빠르게', win(t, pl.rShrink[0], pl.r14 - 0.2));
}

// cell — 분화 전환: 역할이 정해진 세포(메두사의 세포)가 다른 종류(폴립의 세포)로 / s17 고치고 지키는 유전자가 더 많다
function cell(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '분화 전환', '세포가 다른 종류로 바뀐다'], [pl.k17 - 0.2, '2022년 연구', '비결의 단서']]);
  const a1 = 1 - smooth((t - pl.k17 + 0.3) / 0.4), a2 = smooth((t - pl.k17 + 0.1) / 0.4);
  if (a1 > 0.01) {
    // s15 '분화' — 가운데 세포 하나가 먼저 다른 종류로 바뀌어 보이고(추적 고리), s16 '이 해파리의'부터 나머지가 왼쪽에서 오른쪽으로 바뀐다
    const t0 = pl.k16This - 0.2, span = Math.max(1.4, pl.k16Change + 0.6 - t0), PRE = 17;
    W.cells.set({c: W.V(540, 840, 0), gap: 112, q: i => i === PRE ? prog(t, pl.k15Name, pl.k15Name + 1.0)
      : prog(t, t0 + (i % 7) / 6 * (span - 0.7) + Math.floor(i / 7) * 0.04, t0 + (i % 7) / 6 * (span - 0.7) + 0.7 + Math.floor(i / 7) * 0.04)});
    three(stage, t, ['cells'], CAM.cells, a1, 0.4);
    const [px, py] = W.project(W.cells.list[PRE].mesh.position);
    K.tracer(c, px, py, 54, a1 * win(t, pl.k15Name - 0.2, pl.k16This));
    const q = prog(t, pl.k16This, pl.k16Change + 0.6);
    K.tagBox(stage, '해파리 몸의 세포', 540, 540, {alpha: a1 * fadeA(t, pl.k16Fixed) * (1 - q), color: PAL.sky, size: 30});
    K.tagBox(stage, '폴립 몸의 세포로', 540, 540, {alpha: a1 * smooth((q - 0.6) / 0.4), color: PAL.coral, size: 30});
    K.note(stage, '설명용 그림 — 색과 모양은 세포의 종류를 나타냄', 540, NOTE_Y, {alpha: a1 * fadeA(t, pl.k15Name)});
  }
  if (a2 > 0.01) {
    W.genes.set({y0: 760, y1: 1010, q: prog(t, pl.k17Dna - 0.3, pl.k17Dna + 0.9)});
    three(stage, t, ['genes'], CAM.genes, a2, 0.4);
    withAlpha(c, a2, () => {
      K.uText(stage, '불멸의 해파리', 150, 655, {size: 32, weight: 700, color: PAL.pink, ...K.so});
      K.uText(stage, '가까운 종(다 자란 뒤엔 되돌아가지 못함)', 150, 905, {size: 28, weight: 700, color: PAL.muted, ...K.so});
      const qm = fadeA(t, pl.k17Dna + 0.4);
      rect(c, 170, 1100, 34, 34, 6, PAL.gold); K.uText(stage, 'DNA를 고치고 지키는 유전자', 220, 1128, {size: 28, weight: 700, color: PAL.gold, alpha: qm, ...K.so});
      K.tagBox(stage, '더 많다 — 비결의 단서', 820, 655, {alpha: fadeA(t, pl.k17More), color: PAL.gold, size: 28});
    });
    K.note(stage, '설명용 그림 — 토막 수는 실제 개수가 아님', 540, NOTE_Y, {alpha: a2 * fadeA(t, pl.k17Dna)});
  }
}

// limit — s18 복제본 / s19 2년 동안 10번 / s20 먹히면 죽는다 / s21 '불멸'의 뜻
function limit(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '새로 나온 해파리', '유전자가 똑같은 복제본'], [pl.l19 - 0.2, '일본 연구자의 관찰', '2년 동안 10번 다시 젊어짐'],
    [pl.l20 - 0.2, '그래도', '먹히면 죽는다'], [pl.l21 - 0.2, '불멸의 뜻', '늙어 죽지 않을 수도 있다']]);
  const A = [1 - smooth((t - pl.l19 + 0.3) / 0.4), win(t, pl.l19 - 0.1, pl.l20 - 0.3), win(t, pl.l20 - 0.1, pl.l21 - 0.3), fadeA(t, pl.l21 - 0.1)];
  if (A[0] > 0.01) {
    const Cl = W.clones, q = prog(t, pl.l18 - 0.2, pl.l18Same);
    Cl.colony.set({c: W.V(540, 1190, 0), span: 420, spread: 1, grows: [1, 1, 1], t, h: 150});
    Cl.meds.forEach((m, k) => { const a = -Math.PI / 2 + (k - 2) * 0.42, d = 150 + 260 * clamp(q * 1.3 - k * 0.08);
      m.set({pos: W.V(540 + Math.cos(a) * d * 1.15, 1030 + Math.sin(a) * d, 0), R: lerp(20, 62, clamp(q * 1.3 - k * 0.08)), pulse: swim(t + k * 0.5), t, alpha: smooth(q * 5 - k * 0.4)}); });
    three(stage, t, ['clones'], CAM.hero, A[0]);
    K.tagBox(stage, '모두 같은 유전자', 540, 520, {alpha: A[0] * fadeA(t, pl.l18Same), color: PAL.gold, size: 30});
  }
  if (A[1] > 0.01) {
    const k = pl.loops.filter(x => t >= x).length, last = pl.loops[Math.max(0, k - 1)], since = t - last;
    const dip = k > 0 && since < 0.42 ? Math.sin(Math.PI * since / 0.42) : 0;   // 한 번 되돌아갈 때마다 잠깐 줄었다 다시 핌(아주 빠르게 돌린 그림)
    W.solo.medusa.set({pos: W.V(540, 820, 0), R: 115, pulse: swim(t), t, shrink: dip * 0.55, spin: t * 10});
    three(stage, t, ['solo'], CAM.solo, A[1]);
    withAlpha(c, A[1], () => { const cx = 540, cy = 885, r = 255;   // 동그라미 열 개: 위 끝(630)이 큰 숫자 아래 줄(559) 밑, 아래 끝(1140)이 쪽지 위
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 2, on = i < k, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (on) withAlpha(c, 1, () => { c.beginPath(); c.arc(x, y, 18, 0, 6.2832); c.fillStyle = PAL.warmHi; c.fill(); });
        else ring(c, x, y, 18, PAL.grey, 4); }
      K.bigNumber(stage, `${k}번`, 540, 500, {size: 76, color: PAL.warmHi, sub: '2년 동안 다시 젊어진 횟수'}); });
  }
  if (A[2] > 0.01) {
    const F = W.fish, q = prog(t, pl.l20Fish - 0.3, pl.l20Eat + 0.4), x = lerp(-150, 600, q) + Math.max(0, t - pl.l20Eat - 0.4) * 260;
    F.g.position.copy(W.V(x, 860 + Math.sin(t * 3) * 6, 0)); F.g.scale.setScalar(1.15); F.tail.rotation.y = Math.sin(t * 9) * 0.35;
    const eaten = t > pl.l20Eat + 0.35;
    F.prey.set({pos: W.V(680, 840 + Math.sin(t * 1.2) * 10, 0), R: 95, pulse: swim(t), t, visible: !eaten});
    three(stage, t, ['fish'], CAM.fish, A[2]);
    K.tagBox(stage, '물고기, 바다거북에게 먹히면', 540, 560, {alpha: A[2] * fadeA(t, pl.l20Fish), color: PAL.coral, size: 30});
    K.tagBox(stage, '죽는다', 540, 1110, {alpha: A[2] * fadeA(t, pl.l20Die), color: PAL.red, size: 34});
  }
  if (A[3] > 0.01) {
    heroSet(t, {});
    three(stage, t, ['hero'], CAM.hero, A[3]);
    K.tagBox(stage, '조건이 좋으면', 540, 540, {alpha: A[3] * fadeA(t, pl.l21Good), color: PAL.mint, size: 30});
    K.tagBox(stage, '늙어 죽지 않을 수도', 540, 1120, {alpha: A[3] * fadeA(t, pl.l21Old), color: PAL.warmHi, size: 32});
  }
}

// close — 결론 두 줄 + 끝 한 줄, 아래에 되돌아가기 한 바퀴(천천히)
function close(stage, t, p, ctx) {
  const pl = P(ctx), t0 = pl.z22 + 0.3;
  const T = {shrink: [t0, t0 + 1.0], spread: [t0 + 0.8, t0 + 1.6], grow: [t0 + 1.0, t0 + 2.2], bud: [t0 + 2.0, t0 + 2.6], rise: [t0 + 2.6, t0 + 4.6]};
  if (t >= T.rise[1]) heroSet(t, {});
  else { const st = cycleState(t, T); st.hideAdult = t > T.rise[0] + 0.2; heroSet(t, st); }
  three(stage, t, ['hero'], CAM.hero);
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
}

export const scenes = {hook, origin, history, essence, cycle, reverse, cell, limit, close};
