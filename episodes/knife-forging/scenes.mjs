// 116 칼 만들기 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 사철을 숯불에 달궈 쇳덩이 → 쇠를 달구면 원자가 잘 미끄러짐 →
// 두들기면 빈틈이 메워지고 알갱이가 잘아짐 → 접으면 층이 두 배씩 늘고 슬래그가 밀려남 → 벌건 쇠를 물에 담그면 탄소가 갇혀
// 짜임이 비틀림(마르텐사이트) → 날만 빨리 식혀 휨 → 살짝 데워 질기게.
// 무대는 모두 three.js(world3d.mjs): 칼·자루·망치·모루·숯불 가마·사철·쇳덩이·슬래그·원자 격자·쇠 알갱이·물통·기름통·김·거품·
// 진흙 옷·깨진 조각. 2D 는 글·이름표·화살표·숫자만.
// 시간 배율: 달구기·담금질은 실제로 몇 분·몇 초, 접기는 몇 시간 — hook·origin·essence·quench·clay 에 '실제보다 빠르게',
// 원자 격자·알갱이는 '모형'을 적는다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, withAlpha, arrow, line} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.45}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => smooth((t - a) / d) * (1 - smooth((t - b) / d));
const NOTE_Y = 1214;
const bottomNote = (stage, s, a = 1) => K.note(stage, s, 540, NOTE_Y, {alpha: a});
const sceneA = (t, ctx) => fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
const RED = '#FF6A3A', U = 0.01, D2R = Math.PI / 180;
const LV = (x, y, z = 0) => new W.THREE_V(x * U, y * U, z * U);   // 부모 묶음 안의 자리(px, 위가 +)

/** 3D 한 번 그리기: 보일 묶음, 카메라 [yaw, pitch, pivot, zoom], 투명도. 불티 배경(env)은 늘 함께. */
function three(stage, t, names, cam, alpha = 1, env = {}, rect = W.RECT) {
  if (alpha <= 0.01) return;
  W.setEnv(t, env); W.show('env', ...names); W.aim(...cam); W.draw(stage, {alpha, rect});
}
const at = (x, y, z = 0) => W.project(W.V(x, y, z));
const arr = (c, a, b, col, al, w = 4) => { if (al > 0.01) withAlpha(c, al, () => arrow(c, a, b, col, w)); };

// ---------------------------------------------------------------------------------------------------
// 공통 움직임
// ---------------------------------------------------------------------------------------------------
/** 망치 각도: 친 순간 0(머리가 쇠에 닿음), 치기 전 0.35초에 들어 올렸다 내려친다. 쉬는 자세 30도. */
function hamAng(t, hits) {
  let a = 30;
  for (const h of hits) { const d = t - h;
    if (d > -0.35 && d <= -0.15) return lerp(30, 62, smooth((d + 0.35) / 0.2));
    if (d > -0.15 && d <= 0) return 62 * Math.pow(-d / 0.15, 1.4);
    if (d > 0 && d < 0.35) a = 30 * smooth(d / 0.35); }
  return a;
}
/** 망치를 (sx, sy)(화면 px, 쇠 윗면)에 내려치게 둔다. */
function hammerAt(ham, t, hits, sx, sy, size = 110, alpha = 1, z = 0) {
  ham.set({pos: W.V(sx + 2.55 * size, sy - 0.55 * size, z), size, ang: hamAng(t, hits), alpha});
}
/** 튀는 불티: 가장 최근에 친 순간부터 0.7초. */
function sparkPts(t, hits, cx, cy, n = 40, spread = 1) {
  let h0 = null; for (const h of hits) if (t >= h && t - h < 0.75) h0 = h;
  if (h0 === null) return [];
  const d = t - h0;
  return Array.from({length: n}, (_, i) => { const a = Math.PI * (1.05 + 0.9 * W.rnd(i + 3)), sp = (380 + 520 * W.rnd(i + 5)) * spread, dd = d * (0.7 + 0.5 * W.rnd(i + 7));
    if (dd > 0.6) return null;
    return W.V(cx + Math.cos(a) * sp * dd, cy + Math.sin(a) * sp * dd * 0.9 + 900 * dd * dd, (W.rnd(i + 9) - 0.5) * 260 * dd + 30); });
}
/** 김: t0 부터 물 위(cx, cy)에서 피어오른다. */
function steamPts(t, t0, cx, cy, w, n = 60, rise = 340) {
  return Array.from({length: n}, (_, i) => { const d = t - t0 - W.rnd(i + 11) * 0.5; if (d < 0) return null;
    const ph = (d / 1.7 + W.rnd(i + 13) * 0.3) % 1;
    return W.V(cx + (W.rnd(i + 1) - 0.5) * w + Math.sin(t * 2 + i) * 20 * ph, cy - ph * rise, (W.rnd(i + 2) - 0.5) * 140); });
}
const steamR = (t, t0) => i => 0.8 + 2.4 * ((((t - t0) / 1.7 + W.rnd(i + 13) * 0.3) % 1));
/** 깨진 조각이 (cx, cy)에서 튄다. */
function shardsAt(t, t0, cx, cy, n = 14, a = 1, spread = 1) {
  W.hero.shards.L.forEach((s, i) => { const d = t - t0; s.visible = i < n && d >= 0 && a > 0.01; if (!s.visible) return;
    const ang = Math.PI * 2 * W.rnd(i + 41), sp = (160 + 320 * W.rnd(i + 43)) * spread;
    s.position.copy(W.V(cx + Math.cos(ang) * sp * d + (i - n / 2) * 18, cy + Math.sin(ang) * sp * d * 0.6 + 260 * d * d, (W.rnd(i + 45) - 0.5) * 200 * d));
    s.rotation.set(d * 5 * W.rnd(i + 47), d * 7 * W.rnd(i + 49), d * 4); s.scale.setScalar((12 + 22 * W.rnd(i + 51)) * U); });
  W.setA(W.hero.shards.m, a);
}

// ---------------------------------------------------------------------------------------------------
// 칼(hero): 막대 → 칼날. 자루는 clayBack 막대를 칼의 묶음 안에 붙여 쓴다(hook · close), clay 장면에서는 진흙 옷.
// ---------------------------------------------------------------------------------------------------
const H = W.hero;
H.bar.g.add(H.clayBack.g); H.bar.g.add(H.clayEdge.g);   // 진흙 옷·자루는 칼과 함께 움직인다(칼 묶음 안 좌표)
const BLADE = {L: 660, H: 84, T: 22, wedge: 0.85, tip: 1, curve: 0.3};
const RAW = {L: 520, H: 96, T: 52, wedge: 0, tip: 0, curve: 0, mottle: 0.9};
const mixSt = (a, b, q) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? 0, y = b[k] ?? 0; o[k] = typeof x === 'number' && typeof y === 'number' ? lerp(x, y, q) : (q < 0.5 ? x : y); } return o; };
function heroOff() {
  H.bar.set({alpha: 0}); H.hammer.set({alpha: 0}); H.anvil.set({alpha: 0}); H.tank.set({alpha: 0}); H.fire.set({alpha: 0});
  H.sparks.set({pts: [], alpha: 0}); H.steam.set({pts: [], alpha: 0}); H.clayBack.set({alpha: 0}); H.clayEdge.set({alpha: 0}); shardsAt(0, 1, 0, 0, 0, 0);
}
/** 자루: 칼의 왼쪽 끝에 붙인다(휨을 따라 살짝 들린다). */
function handle(st, a = 1) {
  const Lh = 190, Hh = st.H * 0.66, lift = (st.curve ?? 0) * st.H, ang = Math.atan(4 * (st.curve ?? 0) * st.H / st.L);
  const jx = -st.L / 2 + 4, jy = lift + st.H * 0.08;
  H.clayBack.set({pos: LV(jx - Math.cos(ang) * Lh / 2, jy + Math.sin(ang) * Lh / 2, 0), L: Lh, H: Hh, T: st.T * 1.5, tint: '#2B2622', tiltZ: -ang / D2R, alpha: a});
  H.clayEdge.set({pos: LV(jx - 6, jy, 0), L: 14, H: st.H * 1.25, T: st.T * 2.4, tint: '#6A5A3A', alpha: a});   // 날밑(코등이)
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저(실제보다 빠르게): 0초 다 만든 칼 → 벌겋게 달궈짐 → 망치질(불티) → 층이 겹쳐짐(접기) → 물에 담금(김) → 다시 반짝이는 칼
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, _p, ctx) {
  const pl = P(ctx); heroOff();
  const heat = prog(t, pl.hHeat[0], pl.hHeat[1]) * (1 - prog(t, pl.hDip, pl.hDip + 0.9));
  const fireA = smooth((t - pl.hHeat[0]) / 0.3) * (1 - smooth((t - pl.hDip) / 0.5));
  const toRaw = prog(t, pl.hHits[0] - 0.3, pl.hHits[1] + 0.1) * (1 - prog(t, pl.hDone[0] - 0.5, pl.hDone[1]));
  const layers = t > pl.hFold[0] && t < pl.hDone[0] ? Math.pow(2, 1 + Math.floor(clamp((t - pl.hFold[0]) / (pl.hFold[1] - pl.hFold[0])) * 2.99)) : 0;   // 2·4·8층(더 잘면 화면에서 줄무늬가 뭉개진다)
  const dip = prog(t, pl.hDip - 0.15, pl.hDip + 0.15) * (1 - prog(t, pl.hDone[0] - 0.4, pl.hDone[0] + 0.3));
  const y = 900 + 210 * dip, st = {...mixSt(BLADE, {L: 600, H: 110, T: 40, wedge: 0.2, tip: 0, curve: 0}, toRaw), pos: W.V(635, y, 0), heat, layers,
    tiltX: 12 + 8 * Math.sin(t * 0.9), squash: 0.25 * toRaw * (t > pl.hHits[0] && t < pl.hFold[1] ? 1 : 0)};
  H.bar.set(st); handle(st, 1 - smooth(toRaw * 3));
  H.fire.set({t, pos: W.V(600, 930, -260), r: 600, alpha: fireA});
  H.anvil.set({pos: W.V(600, y + st.H / 2 + 4, -20), size: 95, alpha: win(t, pl.hHits[0] - 0.4, pl.hFold[1] + 0.1, 0.2)});
  hammerAt(H.hammer, t, [pl.hHits[0], pl.hHits[1]], 640, y - st.H / 2, 120, win(t, pl.hHits[0] - 0.45, pl.hFold[0], 0.15), 30);
  H.sparks.set({pts: sparkPts(t, [pl.hHits[0], pl.hHits[1]], 640, y - st.H / 2, 40, 1.2), r: 7, rs: i => 0.6 + W.rnd(i + 17)});
  H.tank.set({pos: W.V(600, 1150 + 260 * (1 - win(t, pl.hDip - 0.35, pl.hDone[0] + 0.2, 0.3)), 0), w: 860, h: 230, d: 240, alpha: win(t, pl.hDip - 0.35, pl.hDone[0] + 0.2, 0.3)});
  H.steam.set({pts: steamPts(t, pl.hDip, 600, 1040, 700, 60, 520), r: 26, rs: steamR(t, pl.hDip), alpha: (t > pl.hDip ? 1 : 0) * Math.exp(-Math.max(0, t - pl.hDip - 0.6) / 1.2)});
  const zoom = lerp(1.08, 1.22, smooth((t - 0.05) / 1.2)) - 0.14 * smooth((t - pl.hDip) / 1.5);
  three(stage, t, ['hero'], [-14 + t * 3, 10, [540, 900], zoom], 1, {embers: 0.6 + 0.4 * fireA}, [0, 280, 1080, 1060]);
  bottomNote(stage, '실제보다 빠르게', fadeA(t, 1.2) * (1 - smooth((t - (ctx.scene.end - 0.4)) / 0.4)));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 사철을 숯불 가마에서 달궈 쇳덩이 → 탄소가 고르지 않고 슬래그가 박힌 쇳덩이 → 네 단계 미리 보기
// ---------------------------------------------------------------------------------------------------
const F = W.forge;
function forgeOff(t) { F.set({alpha: 0, fire: 0, pour: 0}, t); F.lump.o.visible = false; F.slag.set({pts: [], alpha: 0}); }
const lumpPt = k => { const p = F.lump.o.geometry.attributes.position, i = (k * 197 + 31) % p.count; F.lump.o.updateMatrixWorld(true);
  return F.lump.o.localToWorld(new W.THREE_V().fromBufferAttribute(p, i).multiplyScalar(1.02)); };
const STEPS = [['달구기', 'o4Heat'], ['두들기기', 'o4Hit'], ['접기', 'o4Fold'], ['담그기', 'o4Dip']];
function origin(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.o2, '옛 일본', '사철을 달궈 쇳덩이로'], [pl.o3, '쇳덩이(타마하가네)', '고르지 않은 쇠'], [pl.o4, '좋은 칼로', '네 단계를 거친다']], a);
  forgeOff(t); heroOff();
  if (t < pl.o3) {
    const sa = 1 - smooth((t - (pl.o3 - 0.35)) / 0.35);
    F.set({pos: W.V(540, 1030, 0), size: 200, tiltX: 24, spin: -18 + t * 1.5, fire: smooth((t - pl.o2Coal + 0.4) / 0.6) * (0.9 + 0.1 * Math.sin(t * 9)), pour: clamp((t - pl.o2Sand + 0.3) / 2.4)}, t);
    const lk = prog(t, pl.o2Lump - 0.2, pl.o2Lump + 0.8);
    F.lump.o.visible = lk > 0.01; F.lump.o.position.copy(W.V(540, lerp(1060, 830, lk), 40)); F.lump.o.scale.setScalar(Math.max(1e-3, 95 * lk) * U); F.lump.o.rotation.set(0.3, t * 0.5, 0.1);
    three(stage, t, ['forge'], [0, 14, [540, 940], 1], a * sa, {embers: 0.8});
    K.tagBox(stage, '사철(모래 같은 철광석)', 330, 560, {alpha: win(t, pl.o2Sand, pl.o2Lump - 0.2) * a, color: PAL.steel});
    K.tagBox(stage, '숯불 가마', 760, 1170, {alpha: win(t, pl.o2Coal, pl.o3 - 0.4) * a, color: PAL.warm});
    K.tagBox(stage, '쇳덩이', 540, 650, {alpha: win(t, pl.o2Lump + 0.6, pl.o3 - 0.4) * a, color: PAL.warm});
    bottomNote(stage, '실제로는 사흘 밤낮을 땐다', win(t, pl.o2Coal + 0.5, pl.o3 - 0.4) * a);
    return;
  }
  if (t < pl.o4) {
    const sa = 1 - smooth((t - (pl.o4 - 0.35)) / 0.35), k = prog(t, pl.o3 - 0.3, pl.o3 + 0.6);
    F.lump.o.visible = true; F.lump.o.position.copy(W.V(540, 860, 0)); F.lump.o.scale.setScalar(lerp(95, 190, k) * U); F.lump.o.rotation.set(0.3, 0.6 + t * 0.35, 0.1);
    const sl = fadeA(t, pl.o3Slag - 0.1, 0.4);
    F.slag.set({pts: Array.from({length: 16}, (_, i) => lumpPt(i)), r: 13, rs: i => 0.7 + 0.6 * W.rnd(i + 61), alpha: sl});
    three(stage, t, ['forge'], [0, 8, [540, 860], 1], a * sa, {embers: 0.5});
    K.tagBox(stage, '어두운 곳 = 탄소 많음', 300, 1140, {alpha: fadeA(t, pl.o3Carbon) * a * sa});
    K.tagBox(stage, '밝은 곳 = 탄소 적음', 790, 1140, {alpha: fadeA(t, pl.o3Mixed - 0.6) * a * sa, color: PAL.steel});
    const sp = W.project(lumpPt(3));
    K.tagBox(stage, '슬래그(찌꺼기)', 540, 520, {alpha: sl * a * sa, color: PAL.slag});
    arr(c, [540, 550], [sp[0], sp[1] - 16], PAL.slag, sl * a * sa * 0.9);
    return;
  }
  // s04: 네 단계 미리 보기(실제보다 빠르게)
  const i = STEPS.reduce((k, [, key], j) => t >= pl[key] - 0.1 ? j : k, -1);
  const heat = prog(t, pl.o4Heat - 0.2, pl.o4Heat + 0.4) * (1 - prog(t, pl.o4Dip + 0.15, pl.o4Dip + 0.9));
  const dip = prog(t, pl.o4Dip - 0.05, pl.o4Dip + 0.3), y = 880 + 200 * dip;
  const st = {...RAW, pos: W.V(540, y, 0), heat, squash: 0.35 * prog(t, pl.o4Hit, pl.o4Hit + 0.3), mottle: 0.9 * (1 - prog(t, pl.o4Fold - 0.1, pl.o4Fold + 0.4)),
    layers: t > pl.o4Fold - 0.1 ? 8 : 0, tiltX: 14, spin: -12 + t};
  H.bar.set(st);
  H.anvil.set({pos: W.V(540, y + 50, -20), size: 85, alpha: 1 - dip});
  hammerAt(H.hammer, t, [pl.o4Hit], 600, y - st.H / 2 * (1 - 0.35 * st.squash), 110, win(t, pl.o4Hit - 0.5, pl.o4Fold, 0.15), 30);
  H.sparks.set({pts: sparkPts(t, [pl.o4Hit], 600, y - 30, 30), r: 6, rs: i => 0.6 + W.rnd(i + 17)});
  H.tank.set({pos: W.V(540, 1140 + 200 * (1 - fadeA(t, pl.o4Dip - 0.35, 0.3)), 0), w: 760, h: 220, d: 230, alpha: fadeA(t, pl.o4Dip - 0.35, 0.3)});
  H.steam.set({pts: steamPts(t, pl.o4Dip, 540, 1035, 600, 50, 420), r: 24, rs: steamR(t, pl.o4Dip), alpha: (t > pl.o4Dip ? 1 : 0) * Math.exp(-Math.max(0, t - pl.o4Dip - 0.6) / 1.4)});
  H.fire.set({t, pos: W.V(540, 920, -260), r: 420, alpha: 0.7 * heat});
  three(stage, t, ['hero'], [-8, 10, [540, 900], 1], a * fadeA(t, pl.o4, 0.35), {embers: 0.5 + 0.5 * heat});
  STEPS.forEach(([s], j) => K.tagBox(stage, s, 165 + j * 250, 520, {alpha: a * (j === i ? 1 : j < i ? 0.55 : 0.3) * fadeA(t, pl.o4 + 0.2), color: j === i ? PAL.warm : PAL.border, size: 28}));
  if (i >= 0) bottomNote(stage, '실제보다 빠르게', a);
}

// ---------------------------------------------------------------------------------------------------
// essence — 달궈 무를 때 두들겨 다듬고 → 빨리 식혀 → 탄소가 갇혀 단단해짐
// ---------------------------------------------------------------------------------------------------
const LAT = W.lattice;
function essence(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx); heroOff();
  K.headList(stage, t, [[pl.e5, '칼 만들기란', '달궈 다듬고, 식혀 굳힌다']], a);
  const heat = prog(t, pl.e5Heat - 0.2, pl.e5Heat + 0.5) * (1 - prog(t, pl.e5Cool, pl.e5Cool + 0.7));
  const hits = [pl.e5Hit, pl.e5Hit + 0.35, pl.e5Hit + 0.7], form = prog(t, pl.e5Hit - 0.1, pl.e5Hit + 1.0);
  const dip = prog(t, pl.e5Cool - 0.15, pl.e5Cool + 0.15) * (1 - prog(t, pl.e5Hard - 0.3, pl.e5Hard + 0.3)), y = 900 + 200 * dip;
  const st = {...mixSt(RAW, BLADE, form), pos: W.V(540, y, 0), heat, tiltX: 12, spin: -6 + Math.sin(t * 0.6) * 6};
  H.bar.set(st);
  H.anvil.set({pos: W.V(540, y + st.H / 2 + 6, -20), size: 90, alpha: 1 - smooth((t - pl.e5Cool + 0.4) / 0.3)});
  hammerAt(H.hammer, t, hits, 600, y - st.H / 2, 110, win(t, pl.e5Hit - 0.5, pl.e5Cool - 0.3, 0.15), 30);
  H.sparks.set({pts: sparkPts(t, hits, 600, y - st.H / 2, 34), r: 6, rs: i => 0.6 + W.rnd(i + 17)});
  const tk = win(t, pl.e5Cool - 0.4, pl.e5Hard, 0.3);
  H.tank.set({pos: W.V(540, 1140 + 220 * (1 - tk), 0), w: 860, h: 220, d: 230, alpha: tk});
  H.steam.set({pts: steamPts(t, pl.e5Cool, 540, 1035, 700, 60, 440), r: 24, rs: steamR(t, pl.e5Cool), alpha: (t > pl.e5Cool ? 1 : 0) * Math.exp(-Math.max(0, t - pl.e5Cool - 0.5) / 1.2)});
  H.fire.set({t, pos: W.V(540, 920, -260), r: 460, alpha: 0.75 * heat});
  const la = win(t, pl.e5Trap - 0.2, ctx.scene.end, 0.3);
  LAT.set({pos: W.V(820, 620, 0), d: 30, heat: 0, carbon: 9, tiltX: 6, spin: -10 + 8 * Math.sin(t * 0.8), alpha: la}, t);
  three(stage, t, ['hero', 'lattice'], [-6, 10, [540, 880], 1], a, {embers: 0.4 + 0.6 * heat});
  K.tagBox(stage, '달궈 무를 때', 300, 560, {alpha: win(t, pl.e5Heat, pl.e5Hit, 0.3) * a, color: PAL.warm});
  K.tagBox(stage, '두들겨 다듬고', 300, 560, {alpha: win(t, pl.e5Hit, pl.e5Cool, 0.3) * a, color: PAL.warm});
  K.tagBox(stage, '빨리 식혀', 300, 560, {alpha: win(t, pl.e5Cool, pl.e5Trap, 0.3) * a, color: PAL.cool});
  K.tagBox(stage, '탄소가 갇힘', 820, 790, {alpha: la * a, color: PAL.cool});
  K.tagBox(stage, '단단해짐', 300, 560, {alpha: fadeA(t, pl.e5Hard - 0.2) * a, color: PAL.coolHi});
  bottomNote(stage, '실제보다 빠르게', a);
}

// ---------------------------------------------------------------------------------------------------
// heat — 천 도로 달구면 원자 층이 잘 미끄러짐 → 차가운 쇠는 갈라지고 뜨거운 쇠는 늘어남
// ---------------------------------------------------------------------------------------------------
const Q = W.quench;
function quenchOff() { for (const k of ['water', 'oil', 'barW', 'barO']) Q[k].set({alpha: 0}); for (const k of ['steamW', 'steamO', 'bubbles']) Q[k].set({pts: [], alpha: 0}); }
function heat(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.h6, '달구는 이유', '원자가 잘 미끄러진다'], [pl.h7, '차가운 쇠 · 뜨거운 쇠', '두들기면 달라진다']], a);
  if (t < pl.h7 - 0.2) {
    const sa = 1 - smooth((t - (pl.h7 - 0.55)) / 0.35), hq = prog(t, pl.h6Deg - 0.3, pl.h6Deg + 0.9);
    const slip = prog(t, pl.h6Slip - 0.1, pl.h6Slip + 0.9) + prog(t, pl.h6Shape, pl.h6Shape + 0.9);
    LAT.set({pos: W.V(540, 930, 0), d: 92, heat: hq, jiggle: 0.5 * hq, slip, carbon: 0, tiltX: 8, spin: -16 + (t - ctx.scene.start) * 1.6, alpha: 1}, t);
    three(stage, t, ['lattice'], [0, 4, [540, 930], 1], a * sa, {embers: 0.3});
    K.bigNumber(stage, '약 1,000도', 540, 520, {alpha: win(t, pl.h6Deg, pl.h7 - 0.6) * a, color: PAL.warmHi});
    K.tagBox(stage, '철 원자', 210, 1180, {alpha: win(t, pl.h6Atoms - 0.2, pl.h7 - 0.6) * a, color: PAL.steel});
    const sp = at(800, 790), al = win(t, pl.h6Slip, pl.h7 - 0.6) * a;
    K.tagBox(stage, '층이 통째로 미끄러짐', 760, 1180, {alpha: al, color: PAL.warm});
    arr(c, [600, 770], [900, 770], PAL.warmHi, al, 5);
    bottomNote(stage, '모형', a * sa * fadeA(t, pl.h6 + 0.5));
    return;
  }
  // s07: 위 = 차가운 쇠, 아래 = 뜨거운 쇠. 같은 망치가 차례로 친다.
  quenchOff(); heroOff();
  const coldHits = [pl.h7Cold + 0.35, pl.h7Hard, pl.h7Crack - 0.05], hotHits = [pl.h7Hot + 0.35, pl.h7Hot + 0.9, pl.h7Free];
  const crack = t > pl.h7Crack - 0.05;
  Q.barW.set({pos: W.V(540, 700, 0), L: 600, H: 66, T: 44, tint: crack ? '#7E848C' : '#A9B0B9', dull: 0.4, heat: 0, tiltX: 14, squash: 0.08 * prog(t, coldHits[0], coldHits[1]), alpha: 1});
  const hs = prog(t, hotHits[0], hotHits[0] + 0.3) * 0.25 + prog(t, hotHits[1], hotHits[1] + 0.3) * 0.25 + prog(t, hotHits[2], hotHits[2] + 0.3) * 0.25;
  Q.barO.set({pos: W.V(540, 1050, 0), L: 600, H: 66, T: 44, heat: 0.85, tiltX: 14, squash: hs, alpha: 1});
  const onHot = t > (pl.h7Crack + pl.h7Hot) / 2, hy = onHot ? 1050 - 33 * (1 - 0.35 * hs) : 700 - 33;
  hammerAt(H.hammer, t, onHot ? hotHits : coldHits, 640, hy, 110, 1, 30);
  H.sparks.set({pts: onHot ? sparkPts(t, hotHits, 640, hy, 36) : [], r: 6, rs: i => 0.6 + W.rnd(i + 17)});
  shardsAt(t, pl.h7Crack - 0.05, 820, 700, 6, 1 - smooth((t - pl.h7Crack - 1.5) / 0.5), 0.8);
  three(stage, t, ['quench', 'hero'], [-4, 10, [540, 880], 1], a * fadeA(t, pl.h7 - 0.2, 0.35), {embers: 0.4});
  K.tagBox(stage, '차가운 쇠', 230, 590, {alpha: a, color: PAL.cool});
  K.tagBox(stage, '뜨거운 쇠', 230, 940, {alpha: a, color: PAL.warm});
  K.tagBox(stage, '딱딱해지다 갈라짐', 540, 800, {alpha: fadeA(t, pl.h7Crack) * a, color: RED});
  K.tagBox(stage, '굳음이 곧 풀려 늘어남', 540, 1150, {alpha: fadeA(t, pl.h7Free - 0.3) * a, color: PAL.warm});
}

// ---------------------------------------------------------------------------------------------------
// hammer — 망치질이 빈틈을 메움 → 늘인 쇠의 알갱이가 잘고 고르게
// ---------------------------------------------------------------------------------------------------
const G = W.grains;
const NX = 34, NY = 16;
function grainPt(i, j, st) { const cw = st.w / NX, ch = st.h / NY, sq = st.squash ?? 0;
  return W.projectObj(G.g, LV((i - (NX - 1) / 2) * cw * (1 + 0.2 * sq), (j - (NY - 1) / 2) * ch * (1 - 0.2 * sq), 20)); }
function hammerScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.m8, '두들기는 이유 1', '빈틈을 메운다'], [pl.m9, '두들기는 이유 2', '알갱이가 잘아진다']], a);
  const hits = [pl.m8Hammer + 0.4, pl.m8Void + 0.3, pl.m8Fill, pl.m8Fill + 0.6, pl.m9Long, pl.m9Long + 0.5, pl.m9Grain, pl.m9Grain + 0.5];
  let fill = 0; [hits[1], hits[2], hits[3]].forEach((h, k) => { fill = Math.max(fill, (k + 1) / 3 * prog(t, h, h + 0.25)); });
  const sq = 0.15 * prog(t, hits[0], hits[0] + 0.3) + 0.5 * prog(t, pl.m9Long - 0.1, pl.m9Grain + 0.7), fine = prog(t, pl.m9Grain - 0.3, pl.m9Grain + 1.2);
  const st = {pos: W.V(540, 930, 0), w: 860, h: 360, squash: sq, fine, fill, tiltX: 12, spin: -10 + Math.sin(t * 0.4) * 6, alpha: 1};
  G.set(st);
  const top = 930 - 180 * (1 - 0.2 * sq) - 6, sx = [430, 620, 520, 700, 380, 660, 480, 600];
  let k = 0; hits.forEach((h, j) => { if (t > h - 0.36) k = j; });
  hammerAt(G.hammer, t, hits, sx[k], top, 120, 1, 60);
  three(stage, t, ['grains'], [0, 10, [540, 900], 1], a, {embers: 0.3});
  const vp = grainPt(12, 10, st), va = win(t, pl.m8Void - 0.2, pl.m8Fill + 0.8) * a;
  K.tagBox(stage, '작은 빈틈', vp[0] - 160, vp[1] - 230, {alpha: va, color: RED});
  arr(c, [vp[0] - 120, vp[1] - 200], [vp[0] - 8, vp[1] - 14], RED, va);
  K.tagBox(stage, '눌러 메움', 820, 1150, {alpha: win(t, pl.m8Fill, pl.m9 - 0.2) * a, color: PAL.warm});
  K.tagBox(stage, '굵고 들쭉날쭉한 알갱이', 540, 1150, {alpha: win(t, pl.m9, pl.m9Grain) * a, color: PAL.steel});
  K.tagBox(stage, '잘고 고른 알갱이', 540, 1150, {alpha: win(t, pl.m9Grain + 0.2, pl.m9Dense) * a, color: PAL.warm});
  K.tagBox(stage, '결이 촘촘하고 튼튼', 540, 1150, {alpha: fadeA(t, pl.m9Dense) * a, color: PAL.warmHi});
  bottomNote(stage, '모형 · 실제 알갱이는 눈에 안 보일 만큼 작다', a * fadeA(t, pl.m8 + 0.6));
}

// ---------------------------------------------------------------------------------------------------
// fold — 반으로 접어 붙임(탄소 많은 층·적은 층이 겹침) → 접을 때마다 슬래그가 밀려나고 층이 두 배 → 15번이면 3만 층
// ---------------------------------------------------------------------------------------------------
const FD = W.fold;
const LIGHT = '#C9CED6', DARK = '#8C939C';
function foldScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.f10, '접는 이유', '탄소가 고르게 섞인다'], [pl.f11, '접는 이유', '슬래그가 밀려난다'], [pl.f12, '몇 번 접을까', '열다섯 번이면 3만 층']], a);
  const hx = 540, hy = 900, hl = 170, hh = 30, T = 46;
  const fq = prog(t, pl.f10Fold - 0.2, pl.f10Fold + 0.9), merged = t > pl.f10Mix - 0.2;
  const dbl = [pl.f11 + 0.3, pl.f11Slag + 0.2, pl.f11Out + 0.3, pl.f11Double, pl.f11Double + 0.8];
  let nFold = 0; dbl.forEach(h => { if (t > h) nFold++; });
  const fifteen = t > pl.f12Fifteen - 0.1, uniform = t > pl.f12Twenty + 0.2;
  const draw = prog(t, pl.f10Mix - 0.2, pl.f10Mix + 1.0);
  if (!merged) {
    FD.left.set({pos: W.V(hx - hl, hy + hh, 0), L: hl * 2, H: hh * 2, T, tint: LIGHT, heat: 0.08, tiltX: 0, alpha: 1});
    FD.hinge.position.copy(W.V(hx, hy, 0)); FD.hinge.rotation.set(0, 0, Math.PI * fq);
    FD.right.set({pos: LV(hl, -hh, 0), L: hl * 2, H: hh * 2, T, tint: DARK, heat: 0.08, alpha: 1});
  } else {
    const L = lerp(hl * 2, 640, draw), Hh = lerp(hh * 4, 64, draw), lay = uniform ? 0 : fifteen ? 48 : Math.pow(2, 1 + nFold);
    FD.left.set({pos: W.V(540, hy + hh - Hh / 2 + hh, 0), L, H: Hh, T, layers: lay, tint: '#ADB3BB', heat: 0.08, tiltX: 0, spin: Math.sin(t * 0.5) * 8, alpha: 1});
    FD.right.set({alpha: 0}); FD.hinge.rotation.set(0, 0, 0);
  }
  const barTop = merged ? hy + 2 * hh - lerp(hh * 4, 64, draw) : (fq > 0.9 ? hy - 2 * hh : hy);
  FD.anvil.set({pos: W.V(540, hy + 2 * hh + 2, -10), size: 105, tiltX: 6, alpha: 1});
  const hits = [pl.f10Join, pl.f10Join + 0.45, pl.f10Mix, pl.f10Mix + 0.5, ...dbl];
  hammerAt(FD.hammer, t, hits, merged ? 640 : 430, barTop, 120, win(t, pl.f10Join - 0.6, pl.f12 - 0.2, 0.2), 30);
  FD.sparks.set({pts: sparkPts(t, hits, merged ? 640 : 430, barTop, 30), r: 6, rs: i => 0.6 + W.rnd(i + 17)});
  // 슬래그: 막대 앞면 안쪽에서 양 끝으로 밀려나며 사라진다
  const so = prog(t, pl.f11Slag - 0.2, pl.f11Out + 1.4), sl = win(t, pl.f11 - 0.2, pl.f11Out + 1.6, 0.3);
  FD.slag.set({pts: Array.from({length: 24}, (_, i) => { const x0 = (W.rnd(i + 71) - 0.5) * 560, side = x0 < 0 ? -1 : 1, x = lerp(x0, side * (360 + 120 * W.rnd(i + 73)), so);
    return W.V(540 + x, hy + 2 * hh - 32 + (W.rnd(i + 75) - 0.5) * 40 + 80 * so * so * W.rnd(i + 77), T / 2 + 4); }), r: 8, rs: i => 0.7 + 0.6 * W.rnd(i + 79), alpha: sl * (1 - smooth((so - 0.75) / 0.25))});
  three(stage, t, ['fold'], [-6, 12, [540, 900], 1], a, {embers: 0.4});
  K.tagBox(stage, '탄소 적은 쪽', 330, 1110, {alpha: win(t, pl.f10 + 0.2, pl.f10Join) * a, color: PAL.steel});
  K.tagBox(stage, '탄소 많은 쪽', 750, 1110, {alpha: win(t, pl.f10 + 0.2, pl.f10Join) * a, color: PAL.border});
  K.tagBox(stage, '겹쳐 고르게 섞임', 540, 1110, {alpha: win(t, pl.f10Mix, pl.f11 - 0.2) * a, color: PAL.warm});
  K.tagBox(stage, '슬래그가 밖으로', 540, 1110, {alpha: win(t, pl.f11Slag, pl.f11Double - 0.2) * a, color: PAL.slag});
  const lay = Math.pow(2, 1 + nFold);
  K.bigNumber(stage, `${lay}층`, 540, 560, {alpha: win(t, pl.f11Double - 0.3, pl.f12 - 0.2) * a, sub: '접을 때마다 두 배'});
  K.bigNumber(stage, '32,768층', 540, 560, {alpha: win(t, pl.f12Fifteen, pl.f12Twenty, 0.3) * a, sub: '열다섯 번 접으면'});
  K.tagBox(stage, '스무 번쯤부터는 더 나아지지 않음', 540, 560, {alpha: fadeA(t, pl.f12Twenty) * a, color: PAL.muted, size: 28});
  bottomNote(stage, '층은 굵게 그림', fadeA(t, pl.f11) * a);
}

// ---------------------------------------------------------------------------------------------------
// quench — 벌건 쇠 속 탄소 → 물에 담가 갇힘 → 짜임이 비틀림(마르텐사이트) → 물과 기름
// ---------------------------------------------------------------------------------------------------
function quenchScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.q13, '물에 담그는 이유', '탄소를 가둔다'], [pl.q15, '담금질', '아주 단단한 짜임'], [pl.q16, '물과 기름', '식는 빠르기가 다르다']], a);
  if (t < pl.q16 - 0.2) {
    const sa = 1 - smooth((t - (pl.q16 - 0.55)) / 0.35), cool = prog(t, pl.q14Cool - 0.1, pl.q14Cool + 0.5), hq = 1 - cool;
    const nc = Math.round(9 * prog(t, pl.q13Carbon - 0.2, pl.q13Carbon + 1.2));
    LAT.set({pos: W.V(540, 920, 0), d: 92, heat: hq, jiggle: 0.45 * hq, carbon: nc, stretch: prog(t, pl.q15Twist - 0.2, pl.q15Twist + 1.2), tiltX: 8, spin: -16 + (t - ctx.scene.start) * 1.4, alpha: 1}, t);
    three(stage, t, ['lattice'], [0, 4, [540, 920], 1], a * sa, {embers: 0.3 * hq});
    const fe = at(540 - 3 * 92, 920 - 2.5 * 92), ca = at(540 - 1.5 * 92, 920 - 1.5 * 92 + 0.0);
    const la = win(t, pl.q13Carbon + 0.6, pl.q14 - 0.2) * a;
    K.tagBox(stage, '철 원자', 210, 560, {alpha: la, color: PAL.steel}); arr(c, [210, 590], [fe[0] - 10, fe[1] - 30], PAL.steel, la * 0.9);
    K.tagBox(stage, '탄소', 870, 560, {alpha: la}); arr(c, [870, 590], [ca[0] + 20, ca[1] - 10], PAL.ink, la * 0.9);
    K.tagBox(stage, '물에 넣어 순식간에 식힘', 540, 560, {alpha: win(t, pl.q14Water, pl.q14Trap, 0.3) * a, color: PAL.cool});
    K.tagBox(stage, '빠져나갈 틈 없이 갇힘', 540, 560, {alpha: win(t, pl.q14Trap, pl.q15, 0.3) * a, color: PAL.coolHi});
    K.tagBox(stage, '짜임이 비틀림', 540, 560, {alpha: win(t, pl.q15Twist, pl.q15Mart, 0.3) * a, color: PAL.cool});
    K.tagBox(stage, '마르텐사이트 = 아주 단단함', 540, 560, {alpha: win(t, pl.q15Mart, pl.q16 - 0.5, 0.3) * a, color: PAL.coolHi});
    bottomNote(stage, '모형 · 원자는 크게, 식는 것은 빠르게', a * sa * fadeA(t, pl.q13 + 0.6));
    return;
  }
  // s16·17: 물통(왼쪽) · 기름통(오른쪽)
  quenchOff();
  const tw = pl.q16Water + 0.3, to = pl.q17Oil + 0.3;
  const dipW = prog(t, tw - 0.15, tw + 0.25), dipO = prog(t, to - 0.15, to + 0.35);
  const hW = 1 - prog(t, tw, tw + 0.7), hO = 1 - prog(t, to, to + 3.2);
  Q.water.set({pos: W.V(290, 1060, 0), w: 400, h: 240, d: 230, liquid: PAL.water, alpha: 1});
  Q.oil.set({pos: W.V(790, 1060, 0), w: 400, h: 240, d: 230, liquid: PAL.oil, alpha: 1});
  const blade = {L: 380, H: 62, T: 22, wedge: 0.8, tip: 1, tiltZ: 90, tiltX: 0};
  Q.barW.set({...blade, pos: W.V(290, lerp(720, 970, dipW), 30), heat: hW, curve: -0.6 * prog(t, pl.q16Bend - 0.1, pl.q16Bend + 0.6), alpha: 1});
  Q.barO.set({...blade, pos: W.V(790, lerp(720, 970, dipO), 30), heat: hO, alpha: 1});
  Q.steamW.set({pts: steamPts(t, tw, 290, 950, 330, 50, 380), r: 24, rs: steamR(t, tw), alpha: (t > tw ? 1 : 0) * Math.exp(-Math.max(0, t - tw - 0.5) / 1.0)});
  Q.steamO.set({pts: steamPts(t, to, 790, 950, 260, 30, 260), r: 20, rs: steamR(t, to), alpha: (t > to ? 0.7 : 0) * Math.exp(-Math.max(0, t - to - 1.5) / 2.0)});
  Q.bubbles.set({pts: Array.from({length: 40}, (_, i) => { const d = t - to - W.rnd(i + 81) * 0.6; if (d < 0) return null; const ph = (d * 0.8 + W.rnd(i + 83)) % 1;
    return W.V(790 + (W.rnd(i + 85) - 0.5) * 160, 1130 - ph * 170, (W.rnd(i + 87) - 0.5) * 120); }), r: 7, alpha: (t > to ? 1 : 0) * (1 - smooth((t - to - 4) / 1))});
  three(stage, t, ['quench'], [0, 12, [540, 900], 1], a * fadeA(t, pl.q16 - 0.2, 0.35), {embers: 0.3});
  K.tagBox(stage, '물', 290, 500, {alpha: a, color: PAL.cool, size: 30});
  K.tagBox(stage, '기름', 790, 500, {alpha: fadeA(t, pl.q17Oil - 0.4) * a, color: PAL.oil, size: 30});
  K.tagBox(stage, '빨리 식음 · 더 단단', 290, 565, {alpha: fadeA(t, tw + 0.6) * a, color: PAL.cool, size: 24});
  K.tagBox(stage, '휨·잔금 위험', 290, 620, {alpha: fadeA(t, pl.q16Bend) * a, color: RED, size: 24});
  K.tagBox(stage, '천천히 식음 · 조금 덜 단단', 790, 565, {alpha: fadeA(t, pl.q17Slow) * a, color: PAL.oil, size: 24});
  K.tagBox(stage, '휨·갈라짐 위험 적음', 790, 620, {alpha: fadeA(t, pl.q17Safe) * a, color: PAL.warmHi, size: 24});
  bottomNote(stage, '실제보다 빠르게 · 휨은 크게 그림', a * fadeA(t, pl.q16Bend));
}

// ---------------------------------------------------------------------------------------------------
// clay — 날에는 얇게, 등에는 두껍게 진흙 → 날만 빨리 식음 → 날은 단단, 등은 질김, 칼이 등 쪽으로 휨
// ---------------------------------------------------------------------------------------------------
function clay(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx); heroOff();
  K.headList(stage, t, [[pl.c18, '진흙 옷', '날에는 얇게, 등에는 두껍게'], [pl.c19, '그래서', '날은 단단, 등은 질기게']], a);
  const dipT = pl.c18Fast - 0.2, heatOn = prog(t, pl.c18Fast - 1.0, pl.c18Fast - 0.4);
  const dip = prog(t, dipT - 0.15, dipT + 0.2) * (1 - prog(t, pl.c19 - 0.2, pl.c19 + 0.4));
  const hE = heatOn * (1 - prog(t, dipT, dipT + 0.5)), hB = heatOn * (1 - prog(t, dipT + 0.3, dipT + 2.6));
  const hfn = y => lerp(hE, hB, smooth((y + 0.5) * 1.6 - 0.3));
  const curve = 0.32 * prog(t, pl.c19Swell - 0.1, pl.c19Curve);
  const y = 860 + 230 * dip, st = {...BLADE, curve, pos: W.V(540, y, 0), heat: hfn, layers: t > pl.c19 ? 2 : 0, tiltX: 10, spin: Math.sin(t * 0.5) * 5};
  H.bar.set(st);
  const off = 1 - fadeA(t, pl.c19 + 0.1, 0.5), cE = fadeA(t, pl.c18Edge - 0.1) * off, cB = fadeA(t, pl.c18Back - 0.1) * off;
  const bH = BLADE.H, eH = 34, kH = bH - eH, cv = h => curve * bH / h;
  H.clayEdge.set({pos: LV(0, -bH / 2 + eH / 2, 0), L: BLADE.L * 0.96, H: eH, T: 12, tint: PAL.clay, curve: cv(eH), tip: 1, heat: y => hE * 0.7, alpha: cE});
  H.clayBack.set({pos: LV(0, bH / 2 - kH / 2, 0), L: BLADE.L * 0.96, H: kH, T: lerp(22, 70, cB), tint: '#A07A4C', curve: cv(kH), tip: 1, mottle: 0.25, heat: y => hB * 0.5, alpha: cB});
  const tk = win(t, dipT - 0.45, pl.c19 + 0.2, 0.3);
  H.tank.set({pos: W.V(540, 1150 + 220 * (1 - tk), 0), w: 900, h: 230, d: 240, alpha: tk});
  H.steam.set({pts: steamPts(t, dipT, 540, 1040, 760, 60, 440), r: 24, rs: steamR(t, dipT), alpha: (t > dipT ? 1 : 0) * Math.exp(-Math.max(0, t - dipT - 0.6) / 1.2)});
  H.fire.set({t, pos: W.V(540, 900, -260), r: 460, alpha: 0.6 * heatOn * (1 - smooth((t - dipT) / 0.3))});
  three(stage, t, ['hero'], [-4, 8, [540, 880], 1], a, {embers: 0.4 + 0.5 * heatOn});
  const edge = at(300, y + 40), back = at(300, y - 40);
  const e1 = win(t, pl.c18Edge, pl.c18Fast - 0.2) * a, b1 = win(t, pl.c18Back, pl.c18Fast - 0.2) * a;
  K.tagBox(stage, '날: 얇게', 220, 1120, {alpha: e1, color: PAL.clay}); arr(c, [240, 1090], [edge[0], edge[1] + 6], PAL.clay, e1 * 0.9);
  K.tagBox(stage, '등: 두껍게', 220, 560, {alpha: b1, color: PAL.clay}); arr(c, [240, 590], [back[0], back[1] - 6], PAL.clay, b1 * 0.9);
  K.tagBox(stage, '날만 빨리 식음', 760, 560, {alpha: win(t, pl.c18Fast, pl.c19 + 0.4) * a, color: PAL.cool});
  const e2 = win(t, pl.c19Edge, ctx.scene.end, 0.3) * a, b2 = win(t, pl.c19Back, ctx.scene.end, 0.3) * a;
  K.tagBox(stage, '날: 단단', 220, 1120, {alpha: e2, color: PAL.coolHi}); arr(c, [240, 1090], [edge[0], edge[1] + 6], PAL.coolHi, e2 * 0.9);
  K.tagBox(stage, '등: 질김', 220, 560, {alpha: b2, color: PAL.steel}); arr(c, [240, 590], [back[0], back[1] - 6], PAL.steel, b2 * 0.9);
  const tp = at(900, y - 30), ca = fadeA(t, pl.c19Curve - 0.3) * a;
  K.tagBox(stage, '등 쪽으로 휜 곡선', 760, 560, {alpha: ca, color: PAL.warm}); arr(c, [790, 590], [tp[0], tp[1] - 20], PAL.warm, ca * 0.9);
  bottomNote(stage, '실제보다 빠르게', a * fadeA(t, pl.c18Fast - 0.3));
}

// ---------------------------------------------------------------------------------------------------
// temper — 막 담금질한 칼은 너무 딱딱해 깨짐 → 200도쯤으로 다시 데우면 질겨져 버팀
// ---------------------------------------------------------------------------------------------------
function temper(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx); heroOff();
  K.headList(stage, t, [[pl.t20, '뜨임', '너무 딱딱하면 깨진다'], [pl.t21, '뜨임', '살짝 데워 질기게']], a);
  const brk = pl.t20Break - 0.1, y = 880, spin = Math.sin(t * 0.5) * 6;
  const second = t > pl.t21 - 0.3, bA = second ? fadeA(t, pl.t21 - 0.2, 0.4) : (t < brk ? 1 : 0);
  const warm = prog(t, pl.t21Warm - 0.3, pl.t21Warm + 1.2) * (1 - prog(t, pl.t21Tough - 0.6, pl.t21Tough));
  const hit2 = pl.t21Tough + 0.2, bounce = t > hit2 ? Math.exp(-(t - hit2) / 0.25) * Math.sin((t - hit2) * 40) : 0;
  H.bar.set({...BLADE, pos: W.V(540, y, 0), layers: 2, heat: 0.2 * warm, curve: 0.3 + 0.12 * bounce, tiltX: 10, spin, alpha: bA});
  H.fire.set({t, pos: W.V(540, 920, -260), r: 420, alpha: 0.35 * warm});
  const hits = second ? [hit2] : [brk];
  hammerAt(H.hammer, t, hits, 640, y - BLADE.H / 2 - 4, 120, second ? win(t, hit2 - 0.6, ctx.scene.end, 0.2) : win(t, pl.t20Hit - 0.2, brk + 0.5, 0.2), 30);
  H.sparks.set({pts: sparkPts(t, hits, 640, y - BLADE.H / 2, 30), r: 6, rs: i => 0.6 + W.rnd(i + 17)});
  shardsAt(t, brk, 560, y, 14, second ? 0 : 1 - smooth((t - brk - 1.4) / 0.5), 1);
  three(stage, t, ['hero'], [-4, 8, [540, 880], 1], a, {embers: 0.4});
  K.tagBox(stage, '막 담금질한 칼: 아주 딱딱함', 540, 560, {alpha: win(t, pl.t20Hard - 0.2, pl.t20Break, 0.3) * a, color: PAL.coolHi});
  K.tagBox(stage, '유리처럼 깨짐', 540, 560, {alpha: win(t, pl.t20Break, pl.t21 - 0.4, 0.3) * a, color: RED});
  K.bigNumber(stage, '약 200도', 540, 560, {alpha: win(t, pl.t21Deg, pl.t21Tough - 0.2, 0.3) * a, sub: '다시 살짝 데움'});
  K.tagBox(stage, '단단함 조금 덜고, 질겨짐', 540, 1150, {alpha: fadeA(t, pl.t21Tough - 0.3) * a, color: PAL.warm});
  K.tagBox(stage, '쳐도 버팀', 540, 560, {alpha: fadeA(t, hit2 + 0.2) * a, color: PAL.warmHi});
}

// ---------------------------------------------------------------------------------------------------
// close — 완성된 칼과 맺음 두 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, _p, ctx) {
  const pl = P(ctx), a = fadeA(t, ctx.scene.start, 0.35); heroOff();
  const heat = win(t, pl.z22Heat - 0.2, pl.z22Cool, 0.4) * 0.9;
  const st = {...BLADE, pos: W.V(635, 930, 0), heat, layers: 2, tiltX: 12 + 10 * Math.sin(t * 0.5), spin: 0};
  H.bar.set(st); handle(st, 1);
  H.fire.set({t, pos: W.V(560, 960, -260), r: 460, alpha: 0.6 * heat});
  H.steam.set({pts: steamPts(t, pl.z22Cool, 570, 1000, 700, 40, 360), r: 22, rs: steamR(t, pl.z22Cool), alpha: (t > pl.z22Cool ? 0.8 : 0) * Math.exp(-Math.max(0, t - pl.z22Cool - 0.4) / 1.0)});
  three(stage, t, ['hero'], [-12 + (t - ctx.scene.start) * 2.2, 10, [540, 930], 1.06], a, {embers: 0.6});
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
}

export const scenes = {hook, origin, essence, heat, hammer: hammerScene, fold: foldScene, quench: quenchScene, clay, temper, close};
