// 115 금 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 두 중성자별이 돌며 다가가 부딪힘 → 중성자가 가득한 물질이 뿜어져
// 나옴 → 원자핵이 중성자를 빠르게 삼킴 → 중성자 하나가 양성자로 바뀌어 주기율표 다음 칸 → 몇 초 만에 금(79번) →
// 흩어진 금이 가스 구름에 섞여 태양과 지구 → 뜨거운 지구에서 금은 철과 함께 중심으로 → 운석이 땅 가까이 금을 다시 실어 옴.
// 무대는 모두 three.js(world3d.mjs): 금반지·중성자별·빛 껍질·원자핵·검출기·망원경·빛띠·별 단면·주기율표 칸·가스 구름·
// 태양·지구 단면·운석·초신성·도는 별의 물줄기. 2D 는 글·이름표·화살표·숫자만.
// 시간 배율: 중성자별 충돌·원자핵 성장은 실제로 1초 안팎, 지구 형성은 수천만 년 — hook·essence·merger·earth·meteor 에
// '실제보다 빠르게', 원자핵·별 단면·제트는 '모형'을 적는다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, withAlpha, arrow} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => smooth((t - a) / d) * (1 - smooth((t - b) / d));
const NOTE_Y = 1214;
const bottomNote = (stage, s, a = 1) => K.note(stage, s, 540, NOTE_Y, {alpha: a});
const sceneA = (t, ctx) => fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
const BLUE = '#8FC8FF', RED = '#FF6A3A';
const blastCol = q => W.C(BLUE).lerp(W.C(RED), clamp(q));

/** 3D 한 번 그리기: 보일 묶음, 카메라 [yaw, pitch, pivot, zoom], 투명도. 별 배경(env)은 늘 함께. */
function three(stage, t, names, cam, alpha = 1, env = {}, rect = W.RECT) {
  if (alpha <= 0.01) return;
  W.setEnv(t, env); W.show('env', ...names); W.aim(...cam); W.draw(stage, {alpha, rect});
}
const at = (x, y, z = 0) => W.project(W.V(x, y, z));
const arr = (c, a, b, col, al, w = 4) => { if (al > 0.01) withAlpha(c, al, () => arrow(c, a, b, col, w)); };

/** 서로 돌며 다가가는 두 별: u 0..1 → 거리 r0 → 0, 돌수록 빨라진다. */
function pair(cx, cy, r0, u, ph = 0) {
  const r = r0 * Math.pow(1 - clamp(u), 0.7), ang = ph + Math.PI * 2 * (1.2 * u + 1.6 * u ** 4);
  const dx = Math.cos(ang) * r, dz = Math.sin(ang) * r;
  return [W.V(cx + dx, cy + dz * 0.25, dz), W.V(cx - dx, cy - dz * 0.25, -dz)];
}
/** 공 모양 무리의 자리(i 번째): 가운데 (x, y), 반지름 R, 납작함 fy. */
const ballPt = (i, n, x, y, R, fy = 1, z0 = 0) => { const yy = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - yy * yy), a = i * 2.39996, k = Math.cbrt(W.rnd(i + 9));
  return W.V(x + Math.cos(a) * rr * R * k, y + yy * R * fy * k, z0 + Math.sin(a) * rr * R * k); };

// ---------------------------------------------------------------------------------------------------
// 묶음 끄기(장면마다 쓰는 물체만 다시 켠다)
// ---------------------------------------------------------------------------------------------------
function heroOff() { const h = W.hero; h.ring.set({alpha: 0}); h.a.set({alpha: 0}); h.b.set({alpha: 0}); h.blast.set({r: 0}); h.bits.set({pts: [], alpha: 0}); }
function nucOff() { const n = W.nuc; n.core.set({alpha: 0}); n.small.set({alpha: 0}); n.a.set({alpha: 0}); n.b.set({alpha: 0}); n.blast.set({r: 0});
  n.neutrons.set({pts: [], alpha: 0}); n.protons.set({pts: [], alpha: 0}); W.setTiles({alpha: 0}); }
function earthOff() { W.gas.puffs.forEach(m => { m.visible = false; }); W.gas.sun.visible = W.gas.halo.visible = false; W.goldDust.set({pts: [], alpha: 0});
  W.earth.set({alpha: 0}); W.meteors.L.forEach(o => { o.g.visible = false; }); W.earthRef.e.visible = false; W.earthRef.balls.forEach(b => { b.visible = false; }); }

// ---------------------------------------------------------------------------------------------------
// 금반지(hook · close)
// ---------------------------------------------------------------------------------------------------
const RING = {x: 540, y: 840, size: 230};
const ringPt = i => { const a = i / 90 * Math.PI * 2 + 0.3; return W.V(RING.x + Math.cos(a) * RING.size, RING.y - Math.sin(a) * RING.size, Math.sin(a * 3 + i) * 12); };
const scatterPt = (i, k) => { const a = i / 90 * Math.PI * 2 + 0.3 + (W.rnd(i) - 0.5) * 0.8, d = RING.size + k * (200 + 260 * W.rnd(i + 4));
  return W.V(RING.x + Math.cos(a) * d, RING.y - Math.sin(a) * d * 0.9, (W.rnd(i + 2) - 0.5) * 300 * k); };
const cloudPt = (i, k) => { const a = W.rnd(i + 21) * Math.PI * 2, d = k * (120 + 300 * Math.sqrt(W.rnd(i + 23)));
  return W.V(RING.x + Math.cos(a) * d, RING.y + Math.sin(a) * d * 0.8, (W.rnd(i + 25) - 0.5) * 260 * k); };
const ringSet = (t, a = 1, o = {}) => W.hero.ring.set({pos: W.V(o.x ?? RING.x, o.y ?? RING.y, 0), size: o.size ?? RING.size, tiltX: 8, spin: o.spin ?? 18 * Math.sin(t * 0.6), tiltZ: 0, alpha: a});

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저(실제보다 빠르게): 0초 금반지 → 금 알갱이로 흩어짐 → 두 중성자별이 돌며 다가가 부딪힘 →
// 빛 껍질이 파랑에서 빨강으로, 그 속에서 금 알갱이가 생겨 다시 반지로 모임
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, _p, ctx) {
  const pl = P(ctx); heroOff();
  const bang = pl.hBang, br = prog(t, pl.hBreak[0], pl.hBreak[1]), ga = prog(t, pl.hGather[0], pl.hGather[1]);
  const ringA = t < pl.hGather[0] ? 1 - smooth((t - pl.hBreak[0]) / 0.25) : smooth((t - (pl.hGather[1] - 0.35)) / 0.35);
  ringSet(t, ringA);
  if (t < bang) {
    const a = smooth((t - pl.hBreak[0]) / 0.1) * (1 - smooth((t - (bang - 0.35)) / 0.3));
    W.hero.bits.set({pts: Array.from({length: 90}, (_, i) => ringPt(i).lerp(scatterPt(i, 1 + 0.3 * (t - pl.hBreak[1])), br)), r: 11, alpha: a});
    const u = prog(t, pl.hSpiral[0], bang), [pa, pb] = pair(RING.x, RING.y, 420, clamp((t - pl.hSpiral[0]) / (bang - pl.hSpiral[0])));
    const sa = smooth((t - pl.hSpiral[0]) / 0.2);
    W.hero.a.set({pos: pa, r: 46 + 10 * u, halo: 1 + u, alpha: sa}); W.hero.b.set({pos: pb, r: 46 + 10 * u, halo: 1 + u, alpha: sa});
  } else {
    const out = clamp((t - bang) / 0.9), k = 1 - Math.exp(-(t - bang) / 0.22);
    const q = prog(t, bang + 0.3, pl.hGather[1] - 0.2), fade = 1 - smooth((t - (pl.hGather[1] - 1.2)) / 1.2);
    W.hero.blast.set({pos: W.V(RING.x, RING.y, 0), r: 120 + 280 * k, core: 0.45 * (1 - 0.6 * q) * (1 - 0.5 * out), color: blastCol(q), coreColor: q < 0.5 ? '#FFFFFF' : '#FFC08A',
      gain: 1.1 - 0.4 * q, shellA: 0.8, coreA: 1 - 0.5 * q, alpha: fade});
    const ba = smooth((t - bang - 0.15) / 0.3) * (1 - smooth((t - (pl.hGather[1] - 0.05)) / 0.3));
    W.hero.bits.set({pts: Array.from({length: 90}, (_, i) => cloudPt(i, smooth(out)).lerp(ringPt(i), ga)), r: 11, alpha: ba});
  }
  const zoom = lerp(1, 0.78, smooth((t - 0.05) / 1.0)) + 0.22 * smooth((t - pl.hGather[0]) / 2);
  three(stage, t, ['hero'], [-8 + t * 2.5, 6, [RING.x, RING.y], zoom], 1, {}, [0, 280, 1080, 1060]);   // 훅은 빛 껍질이 커서 무대를 위아래로 넓힌다(280~1340)
  bottomNote(stage, '실제보다 빠르게 · 모형', fadeA(t, 1.2) * (1 - smooth((t - (ctx.scene.end - 0.4)) / 0.4)));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 2017년 8월 17일 중력파 검출 → 망원경이 찾은 빛 → 빛의 색이 파랑에서 빨강으로(무거운 원소의 흔적)
// ---------------------------------------------------------------------------------------------------
function scopeOff() { W.scope.set({pos: W.V(0, 0), alpha: 0}); W.spectrum.set({alpha: 0}); W.scopeStars.a.set({alpha: 0}); W.scopeStars.b.set({alpha: 0}); W.scopeStars.blast.set({r: 0}); }
function origin(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.o2, '2017년 8월 17일', '중력파가 잡혔다'], [pl.o3, '2017년 8월 17일', '망원경이 빛을 찾았다'], [pl.o4, '빛의 색', '무거운 원소의 흔적']], a);
  if (t < pl.o3) {
    const sa = 1 - smooth((t - (pl.o3 - 0.35)) / 0.35), w = win(t, pl.o2Shake - 0.5, pl.o3 + 1, 0.5);
    W.detector.set({pos: W.V(470, 980, 0), size: 105, tiltX: 0, spin: -40 + t * 2, wave: w, phase: t * 16, ringQ: t * 0.45});
    three(stage, t, ['detector'], [0, 34, [540, 960], 1.05], a * sa, {stars: 0.6});
    K.bigNumber(stage, '2017', 540, 520, {alpha: win(t, pl.o2Year - 0.1, pl.o3 - 0.4) * a, sub: '8월 17일'});
    K.tagBox(stage, '중력파 검출기', 300, 1150, {alpha: win(t, pl.o2Det, pl.o3 - 0.4) * a});
    K.tagBox(stage, '1억 3천만 광년 밖에서 온 떨림', 620, 700, {alpha: win(t, pl.o2Far, pl.o3 - 0.4) * a, color: PAL.cool});
    bottomNote(stage, '떨림은 크게 부풀려 그림', win(t, pl.o2Shake, pl.o3 - 0.4) * a);
    return;
  }
  scopeOff();
  if (t < pl.o4) {
    const sa = 1 - smooth((t - (pl.o4 - 0.35)) / 0.35), u = clamp((t - pl.o3) / Math.max(0.3, pl.o3Hit - pl.o3));
    const [pa, pb] = pair(760, 620, 150, u, 0.8), hit = t >= pl.o3Hit;
    W.scope.set({pos: W.V(330, 1080, 0), size: 150, spin: -10, alpha: 1});
    if (!hit) { W.scopeStars.a.set({pos: pa, r: 26, alpha: 1}); W.scopeStars.b.set({pos: pb, r: 26, alpha: 1}); }
    else { const k = 1 - Math.exp(-(t - pl.o3Hit) / 0.3); W.scopeStars.blast.set({pos: W.V(760, 620, 0), r: 40 + 150 * k, core: 0.4, color: BLUE, gain: 1.1, alpha: 1}); }
    three(stage, t, ['scope'], [0, 6, [540, 900], 1], a * sa);
    const L = win(t, pl.o3Light - 0.2, pl.o4 - 0.4) * a * sa, m = at(470, 870), s = at(700, 680);
    arr(c, s, m, PAL.coolHi, L, 5);
    K.tagBox(stage, '두 중성자별이 부딪힘', 760, 470, {alpha: win(t, pl.o3Hit, pl.o4 - 0.4) * a, color: PAL.cool});
    K.tagBox(stage, '망원경', 330, 1200, {alpha: win(t, pl.o3Scope, pl.o4 - 0.4) * a});
    return;
  }
  const q = prog(t, pl.o4Change - 0.2, pl.o4Heavy + 0.6);
  W.scopeStars.blast.set({pos: W.V(540, 760, 0), r: 200, core: 0.4 * (1 - 0.5 * q), color: blastCol(q), coreColor: q < 0.5 ? '#FFFFFF' : '#FFC08A', gain: 1.1 - 0.3 * q, alpha: 1});
  W.spectrum.set({pos: W.V(540, 1100, 0), w: 760, q: lerp(0.12, 0.9, q), alpha: fadeA(t, pl.o4Color - 0.3)});
  three(stage, t, ['scope'], [0, 4, [540, 900], 1], a * fadeA(t, pl.o4, 0.35));
  const kn = at(540 + (lerp(0.12, 0.9, q) - 0.5) * 760, 1100);
  K.tagBox(stage, q < 0.5 ? '파랗게 빛남' : '붉게 바뀜', kn[0], 1180, {alpha: fadeA(t, pl.o4Color) * a, color: q < 0.5 ? PAL.cool : PAL.red});
  K.tagBox(stage, '철보다 무거운 원소가 막 생김', 540, 500, {alpha: win(t, pl.o4Heavy, ctx.scene.end - 0.4) * a, color: PAL.gold});
}

// ---------------------------------------------------------------------------------------------------
// essence — 두 중성자별이 부딪혀 쏟아진 중성자를 원자핵이 빠르게 삼켜 금이 된다
// ---------------------------------------------------------------------------------------------------
const NUCP = [540, 960];
const streamPt = (i, t, src, dst, speed = 1.4) => { const ph = ((t * speed + W.rnd(i + 31)) % 1), s = W.V(src[0] + (W.rnd(i + 33) - 0.5) * 260, src[1] + (W.rnd(i + 35) - 0.5) * 80, (W.rnd(i + 37) - 0.5) * 200);
  return s.lerp(W.V(dst[0], dst[1], 0), easeInOut(ph)); };
function essence(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx); nucOff();
  K.headList(stage, t, [[ctx.scene.start, '한 줄로', '금']], a);
  const u = clamp((t - ctx.scene.start) / Math.max(0.4, pl.e5Stars + 0.3 - ctx.scene.start)), hit = t >= pl.e5Stars + 0.3;
  if (!hit) { const [pa, pb] = pair(540, 560, 150, u, 1.2); W.nuc.a.set({pos: pa, r: 26, alpha: 1}); W.nuc.b.set({pos: pb, r: 26, alpha: 1}); }
  else { const k = 1 - Math.exp(-(t - pl.e5Stars - 0.3) / 0.3); W.nuc.blast.set({pos: W.V(540, 560, -80), r: 60 + 160 * k, core: 0.4, color: BLUE, gain: 1.3, alpha: 1 - 0.5 * smooth((t - pl.e5Swallow) / 1.5)}); }
  const flow = win(t, pl.e5Pour - 0.2, ctx.scene.end - 0.3, 0.3);
  W.nuc.neutrons.set({pts: Array.from({length: 40}, (_, i) => streamPt(i, t, [540, 600], NUCP, 0.9)), r: 13, alpha: flow});
  const g = prog(t, pl.e5Swallow - 0.3, pl.e5Elem + 0.3);
  W.nuc.core.set({pos: W.V(...NUCP, 0), size: lerp(78, 120, g), count: Math.round(lerp(56, 197, g)), spin: t * 20, alpha: 1});
  three(stage, t, ['nuc'], [0, 6, [540, 900], 1], a);
  K.tagBox(stage, '중성자', 820, 760, {alpha: win(t, pl.e5Pour, ctx.scene.end - 0.4) * a, color: PAL.neutron});
  K.tagBox(stage, g < 0.98 ? '원자핵이 중성자를 삼킴' : '금 원자핵', 540, 1140, {alpha: win(t, pl.e5Swallow, ctx.scene.end - 0.4) * a, color: g < 0.98 ? PAL.border : PAL.gold});
  bottomNote(stage, '실제보다 빠르게 · 모형', win(t, pl.e5Pour, ctx.scene.end - 0.4) * a);
}

// ---------------------------------------------------------------------------------------------------
// star — 별은 가벼운 원자핵을 합쳐 빛난다 → 층이 차례로 생겨 가운데 철 → 철에서 핵융합 멈춤 → 금은 여기서 안 생김
// ---------------------------------------------------------------------------------------------------
function star(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.s6, '별 속 핵융합', '합치며 빛난다'], [pl.s7, '별 속 핵융합', '철에서 멈춘다'], [pl.s8, '그래서', '금은 별 속에서 안 생긴다']], a);
  const layers = 1 + 5 * prog(t, pl.s6Energy - 0.2, pl.s7Iron + 0.2), stop = prog(t, pl.s7Stop - 0.3, pl.s7Stop + 0.8);
  const SX = 470, SY = 880, SS = 330;
  W.star.set({pos: W.V(SX, SY, 0), size: SS, tiltX: 12, spin: 62 + Math.sin(t * 0.3) * 6, layers, ironGrow: 1 + 0.15 * win(t, pl.s7Iron, pl.s7NoE + 0.6), glow: 1 - 0.7 * stop});
  // 합쳐지는 두 원자핵(별 바깥 수소층 앞): s6 동안 세 번 되풀이
  const cyc = ((t - pl.s6) / 1.3) % 1, on = t > pl.s6 && t < pl.s7 + 0.3;
  W.star.bits.forEach((b, k) => { b.visible = on && cyc < 0.6; const d = (1 - clamp(cyc / 0.6)) * 0.22 * (k ? 1 : -1);
    b.position.set(-0.25 + d, 0.5, 0.75); b.scale.setScalar(0.05); });
  W.star.fuse.set({pos: new W.THREE_V(-0.25, 0.5, 0.75), r: on && cyc >= 0.6 ? 16 * (1 - (cyc - 0.6) / 0.4) + 2 : 0, core: 0.5, color: '#FFE0A0', gain: 1.4, alpha: 1});
  three(stage, t, ['star'], [0, 6, [540, 880], 1], a, {stars: 0.7});
  // 층 이름(오른쪽 칸)
  W.LAYERS.forEach(([nm, col], i) => K.tagBox(stage, i === 5 ? '철' : nm, 905, 640 + i * 76, {size: 24, color: col,
    alpha: clamp(layers - i) * a * fadeA(t, pl.s6Energy - 0.2) * (i === 5 && t > pl.s7Iron ? 1 : 0.85)}));
  K.tagBox(stage, '+ 빛 에너지', 300, 560, {alpha: win(t, pl.s6Energy, pl.s7 + 0.2) * a, color: PAL.warm});
  K.tagBox(stage, '철을 합쳐도 에너지 안 나옴', 470, 1170, {alpha: win(t, pl.s7NoE, pl.s8 - 0.2) * a, color: PAL.red});
  K.tagBox(stage, '금(79번)은 철(26번)보다 훨씬 무거움', 540, 1170, {alpha: win(t, pl.s8Gold, ctx.scene.end - 0.4) * a, color: PAL.gold});
  bottomNote(stage, '별 단면은 모형', a * fadeA(t, pl.s6 + 0.5));
}

// ---------------------------------------------------------------------------------------------------
// neutron — 금 원자핵(양성자 79 + 중성자 118) → 양성자는 밀려나고 중성자는 붙는다 → 중성자가 양성자로 바뀌면 다음 칸 →
// 수없이 되풀이되려면 중성자가 아주 많은 곳
// ---------------------------------------------------------------------------------------------------
const ELEM = [['Ir', '77'], ['Pt', '78'], ['Au', '79'], ['Hg', '80'], ['Tl', '81']];
function neutron(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx); nucOff();
  K.headList(stage, t, [[pl.n9, '금 원자핵', '양성자 79 + 중성자 118'], [pl.n10, '전기가 없는 중성자', '밀려나지 않고 붙는다'], [pl.n11, '중성자 → 양성자', '주기율표 다음 칸'],
    [pl.n12, '되풀이되려면', '중성자가 아주 많은 곳']], a);
  const tabK = prog(t, pl.n11 - 0.2, pl.n11 + 0.6), NX = 540, NY = lerp(900, 760, tabK), NS = lerp(170, 140, tabK);
  // 9: 금 원자핵 — 양성자·중성자 차례로 밝게
  const pHi = win(t, pl.n9P, pl.n9N + 0.1, 0.25), nHi = win(t, pl.n9N, pl.n10, 0.25);
  const flip = t >= pl.n11Flip, flipI = 196;
  const fq = win(t, pl.n11Flip - 0.1, pl.n11Next + 0.6, 0.15);
  W.nuc.core.set({pos: W.V(NX, NY, 0), size: NS, count: t < pl.n11 ? 196 : (t < pl.n11Flip - 0.6 ? 196 : 197), spin: t * 10, alpha: 1,
    protons: i => i === flipI ? flip : (pHi > 0.5 ? W.nuc.core.isP(i) : nHi > 0.5 ? false : W.nuc.core.isP(i)), flash: {i: flipI, q: fq}});
  // 10: 양성자 하나는 왼쪽에서 와서 튕겨 나가고, 중성자 하나는 오른쪽에서 와서 붙는다
  if (t >= pl.n10 && t < pl.n11 + 0.3) {
    const pu = clamp((t - pl.n10) / Math.max(0.5, pl.n10Push + 0.3 - pl.n10)), back = clamp((t - (pl.n10Push + 0.3)) / 0.8);
    const px = back > 0 ? lerp(NX - NS - 40, 140, easeInOut(back)) : lerp(120, NX - NS - 40, easeInOut(pu));
    W.nuc.protons.set({pts: [W.V(px, NY - 40 * back, 0)], r: 22, alpha: 1 - smooth((t - pl.n11) / 0.3)});
    const nu = clamp((t - pl.n10Push) / Math.max(0.5, pl.n10Stick - pl.n10Push));
    W.nuc.neutrons.set({pts: [W.V(lerp(960, NX + NS * 0.92, easeInOut(nu)), NY + 20, 30)], r: 22, alpha: 1 - smooth((t - pl.n11) / 0.3)});
  }
  // 11: 주기율표 칸 다섯(77~81) — 바뀌면 78 → 79
  const TW = 128, X0 = 540 - 2 * TW * 1.08, TY = 1110;
  if (t >= pl.n11 - 0.2 && t < pl.n12 + 0.4) {
    const ta = smooth((t - (pl.n11 - 0.2)) / 0.4) * (1 - smooth((t - pl.n12) / 0.4)), on = lerp(1, 2, prog(t, pl.n11Next - 0.2, pl.n11Next + 0.4));
    W.setTiles({x0: X0, y: TY, w: TW, on, alpha: ta});
  }
  // 12: 중성자 비 — 사방에서 쏟아져 들어온다
  const rain = win(t, pl.n12Many - 0.3, ctx.scene.end - 0.2, 0.4);
  if (rain > 0.01) W.nuc.neutrons.set({pts: Array.from({length: 60}, (_, i) => { const ph = (t * 0.9 + W.rnd(i + 51)) % 1, dir = ballPt(i, 60, 0, 0, 1);
    return W.V(NX, NY, 0).add(dir.normalize().multiplyScalar((NS + 40 + 520 * (1 - easeInOut(ph))) * 0.01)); }), r: 12, alpha: rain});
  three(stage, t, ['nuc'], [0, 4, [540, 900], 1], a);
  // 이름표
  K.tagBox(stage, '양성자 79개', 250, 560, {alpha: win(t, pl.n9P, pl.n10 - 0.2) * a, color: PAL.proton});
  K.tagBox(stage, '중성자 118개', 830, 560, {alpha: win(t, pl.n9N, pl.n10 - 0.2) * a, color: PAL.neutron});
  K.tagBox(stage, '+ 전기 → 밀려남', 230, 640, {alpha: win(t, pl.n10Push - 0.3, pl.n11 - 0.2) * a, color: PAL.proton});
  K.tagBox(stage, '전기 없음 → 붙음', 850, 640, {alpha: win(t, pl.n10Stick - 0.4, pl.n11 - 0.2) * a, color: PAL.neutron});
  K.tagBox(stage, '중성자 → 양성자', 540, 540, {alpha: win(t, pl.n11Flip - 0.1, pl.n12 - 0.2) * a, color: PAL.gold});
  if (t >= pl.n11 - 0.2 && t < pl.n12 + 0.4) {
    const ta = a * smooth((t - (pl.n11)) / 0.4) * (1 - smooth((t - pl.n12) / 0.4)), on = lerp(1, 2, prog(t, pl.n11Next - 0.2, pl.n11Next + 0.4));
    ELEM.forEach(([sym, z], i) => { const p = at(X0 + i * TW * 1.08, TY), hi = Math.max(0, 1 - Math.abs(i - on));
      withAlpha(c, ta, () => { stage.text(sym, p[0], p[1] + 6, {role: 'display', weight: 700, size: 40, color: hi > 0.5 ? '#2A1E08' : PAL.ink, align: 'center'});
        stage.text(z, p[0], p[1] - 38, {size: 22, weight: 600, color: hi > 0.5 ? '#2A1E08' : PAL.muted, align: 'center'}); }); });
  }
  K.tagBox(stage, '눈 깜짝할 사이에 수없이', 540, 1150, {alpha: win(t, pl.n12Blink, ctx.scene.end - 0.4) * a, color: PAL.neutron});
  bottomNote(stage, '원자핵은 모형', a * (1 - win(t, pl.n11 - 0.2, pl.n12 + 0.2)) * (1 - win(t, pl.n12Blink - 0.3, ctx.scene.end + 1)));
}

// ---------------------------------------------------------------------------------------------------
// merger — 중성자별(거의 중성자) → 서로 돌다 부딪혀 뿜어짐 → 원자핵이 몇 초 만에 금·백금만큼 무거워짐 → 지구 질량의 200배쯤
// ---------------------------------------------------------------------------------------------------
function merger(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[pl.m13, '중성자별', '거의 중성자 덩어리'], [pl.m14, '두 중성자별이', '부딪히면'], [pl.m15, '몇 초 만에', '금과 백금까지'], [pl.m16, '충돌 한 번에', '지구 질량의 200배쯤']], a);
  if (t < pl.m16) {
    nucOff(); earthOff();
    if (t < pl.m14) {     // 13: 별 하나 + 그 속(중성자만)
      W.nuc.a.set({pos: W.V(320, 880, 0), r: 130, halo: 1, alpha: 1});
      W.nuc.core.set({pos: W.V(790, 880, 0), size: 140, count: 197, spin: t * 12, protons: () => false, alpha: fadeA(t, pl.m13Only - 0.3)});
    } else if (t < pl.m15) {   // 14: 서로 돌다 부딪혀 뿜어짐
      const hit = pl.m14Hit + 0.2, u = clamp((t - pl.m14) / Math.max(0.6, hit - pl.m14));
      if (t < hit) { const [pa, pb] = pair(540, 860, 330, u); W.nuc.a.set({pos: pa, r: 70, halo: 1.3, alpha: 1}); W.nuc.b.set({pos: pb, r: 70, halo: 1.3, alpha: 1}); }
      else { const k = 1 - Math.exp(-(t - hit) / 0.35);
        W.nuc.blast.set({pos: W.V(540, 860, -60), r: 100 + 220 * k, core: 0.4, color: BLUE, gain: 1.1, alpha: 1});
        W.nuc.neutrons.set({pts: Array.from({length: 70}, (_, i) => W.V(540, 860, 0).add(ballPt(i, 70, 0, 0, 1).normalize().multiplyScalar((60 + 560 * k * (0.5 + 0.5 * W.rnd(i + 70))) * 0.01))), r: 12, alpha: 1}); }
    } else {                   // 15: 뿜어진 물질 속 원자핵이 중성자를 삼키며 커짐
      const g = prog(t, pl.m15Swallow - 0.2, pl.m15Heavy + 0.3);
      W.nuc.blast.set({pos: W.V(540, 860, -300), r: 380, core: 0.12, color: blastCol(g), gain: 0.7, shellA: 0.35, alpha: 1});
      W.nuc.neutrons.set({pts: Array.from({length: 50}, (_, i) => streamPt(i, t, [540 + (i % 2 ? 380 : -380), 860 + (W.rnd(i) - 0.5) * 500], [540, 880], 1.1)), r: 12, alpha: 1});
      W.nuc.core.set({pos: W.V(540, 880, 0), size: lerp(70, 135, g), count: Math.round(lerp(56, 197, g)), spin: t * 25, alpha: 1});
    }
    three(stage, t, ['nuc'], [0, 5, [540, 880], 1], a);
    K.tagBox(stage, '중성자별', 320, 1080, {alpha: win(t, pl.m13, pl.m14 - 0.3) * a, color: PAL.cool});
    K.tagBox(stage, '속은 거의 중성자', 790, 1080, {alpha: win(t, pl.m13Only - 0.2, pl.m14 - 0.3) * a, color: PAL.neutron});
    K.tagBox(stage, '중성자가 가득한 물질', 540, 1180, {alpha: win(t, pl.m14Spray, pl.m15 - 0.2) * a, color: PAL.neutron});
    K.bigNumber(stage, '몇 초', 540, 560, {alpha: win(t, pl.m15Sec - 0.1, pl.m16 - 0.3) * a});
    K.tagBox(stage, '철 → 금·백금만큼 무거워짐', 540, 1110, {alpha: win(t, pl.m15Heavy - 0.4, pl.m16 - 0.3) * a, color: PAL.gold});
    bottomNote(stage, '실제보다 빠르게 · 모형', a * fadeA(t, pl.m14));
    return;
  }
  // 16: 지구 하나 vs 금 공 200 개(공 하나 = 지구 질량)
  nucOff(); earthOff();
  const n = Math.round(200 * prog(t, pl.m16Gold, pl.m16Times + 0.3)), ea = fadeA(t, pl.m16 - 0.1, 0.3);
  W.earthRef.e.visible = true; W.earthRef.e.position.copy(W.V(250, 880, 0)); W.earthRef.e.scale.setScalar(0.3);
  W.earthRef.balls.forEach((b, i) => { b.visible = i < n; if (!b.visible) return; b.position.copy(ballPt(i, 200, 700, 880, 200, 1)); b.scale.setScalar(0.22); });
  three(stage, t, ['earth'], [0, 8, [540, 880], 1], a * ea, {stars: 0.6});
  K.tagBox(stage, '지구', 250, 990, {alpha: a * ea});
  K.bigNumber(stage, '200배쯤', 700, 560, {alpha: fadeA(t, pl.m16Times - 0.2) * a, sub: '금 공 하나 = 지구 질량'});
  bottomNote(stage, '많게 잡은 추정', fadeA(t, pl.m16Times) * a);
}

// ---------------------------------------------------------------------------------------------------
// earth — 흩어진 금이 가스 구름에 섞임 → 구름에서 태양과 지구 → 뜨거운 지구에서 금은 철과 함께 중심으로
// ---------------------------------------------------------------------------------------------------
function earthScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx); earthOff();
  K.headList(stage, t, [[pl.t17, '구름에서', '태양과 지구'], [pl.t18, '뜨거운 지구', '금은 중심으로']], a);
  if (t < pl.t18) {
    const k = prog(t, pl.t17Sun - 0.6, pl.t17Sun + 1.2), sw = t * 0.25;
    W.gas.puffs.forEach((m, i) => { m.visible = true; const ang = W.rnd(i + 3) * 6.283 + sw * (1 + k), d = (150 + 300 * W.rnd(i + 5)) * (1 - 0.7 * k);
      m.position.copy(W.V(540 + Math.cos(ang) * d, 880 + Math.sin(ang) * d * 0.45, Math.sin(ang) * d * 0.5)); m.scale.setScalar((90 + 60 * W.rnd(i + 7)) * 0.01 * (1 - 0.5 * k));
      m.material.opacity = 0.12 * (1 - 0.8 * k); });
    W.goldDust.set({pts: Array.from({length: 60}, (_, i) => { const ang = W.rnd(i + 41) * 6.283 + sw * (1.2 + k), d = (60 + 340 * W.rnd(i + 43)) * (1 - 0.75 * k);
      return W.V(540 + Math.cos(ang) * d, 880 + Math.sin(ang) * d * 0.45 + (W.rnd(i + 45) - 0.5) * 60, Math.sin(ang) * d * 0.5); }), r: 7, alpha: 1 - 0.6 * k});
    W.gas.sun.visible = W.gas.halo.visible = k > 0.02; W.gas.sun.position.copy(W.V(540, 880, 0)); W.gas.sun.scale.setScalar(0.9 * k); W.gas.halo.position.copy(W.V(540, 880, 0)); W.gas.halo.scale.setScalar(1.8 * k);
    const ea = smooth((k - 0.4) / 0.4), ang = t * 0.5;
    W.earth.set({pos: W.V(540 + Math.cos(ang) * 330, 880 + Math.sin(ang) * 80, Math.sin(ang) * 200), size: 46, spin: t * 30, hot: 1, alpha: ea});
    three(stage, t, ['earth'], [0, 8, [540, 880], 1], a, {stars: 0.7});
    K.tagBox(stage, '가스 구름 + 금', 540, 1150, {alpha: win(t, pl.t17Gas, pl.t17Sun) * a, color: PAL.gold});
    K.tagBox(stage, '태양', 540, 1150, {alpha: win(t, pl.t17Sun + 0.3, pl.t18 - 0.2) * a, color: PAL.warm});
    const ep = at(540 + Math.cos(ang) * 330, 880 + Math.sin(ang) * 80, Math.sin(ang) * 200);
    K.tagBox(stage, '지구', ep[0], ep[1] - 80, {alpha: win(t, pl.t17Sun + 0.6, pl.t18 - 0.2) * a * ea});
    bottomNote(stage, '실제보다 빠르게', a);
    return;
  }
  // 18: 녹은 지구 단면, 금 알갱이가 중심으로 가라앉음
  const EX = 540, EY = 900, ES = 320, sink = prog(t, pl.t18Iron - 0.3, pl.t18End + 0.4);
  W.earth.set({pos: W.V(EX, EY, 0), size: ES, tiltX: 14, spin: 80, hot: 1, alpha: 1});
  W.goldDust.set({pts: Array.from({length: 60}, (_, i) => { const th = (W.rnd(i + 61) - 0.5) * 1.3, ph = (W.rnd(i + 63) - 0.5) * 1.4, r0 = 0.6 + 0.35 * W.rnd(i + 65);
    const r = lerp(r0, 0.08 + 0.18 * W.rnd(i + 67), smooth(clamp(sink * 1.25 - 0.25 * W.rnd(i + 69))));
    return W.V(EX + Math.sin(th) * Math.cos(ph) * r * ES, EY - Math.sin(ph) * r * ES, Math.cos(th) * Math.cos(ph) * r * ES + 30); }), r: 9, alpha: 1});
  three(stage, t, ['earth'], [0, 8, [EX, EY], 1], a * fadeA(t, pl.t18, 0.35), {stars: 0.6});
  K.tagBox(stage, '녹은 바위', 860, 620, {alpha: win(t, pl.t18Hot, ctx.scene.end - 0.4) * a, color: PAL.warm});
  K.tagBox(stage, '철 + 금 → 중심(핵)', 540, 1170, {alpha: win(t, pl.t18Iron, ctx.scene.end - 0.4) * a, color: PAL.gold});
  bottomNote(stage, '지구 단면은 모형', a * fadeA(t, pl.t18 + 0.3) * (1 - win(t, pl.t18Iron - 0.2, ctx.scene.end + 1)));
}

// ---------------------------------------------------------------------------------------------------
// meteor — 지구가 생기고 2억 년쯤 뒤 쏟아진 운석이 땅 가까이 금을 다시 실어 옴
// ---------------------------------------------------------------------------------------------------
function meteor(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx); earthOff();
  K.headList(stage, t, [[pl.r19, '지금 캐는 금은', '운석이 실어 왔다']], a);
  const EX = 540, EY = 1010, ES = 290;
  W.earth.set({pos: W.V(EX, EY, 0), size: ES, tiltX: 18, spin: 80 + t * 4, hot: 0, alpha: 1});
  const N = 9, hits = [];
  for (let i = 0; i < N; i++) {
    const t0 = pl.r19Rain - 0.6 + i * 0.32, u = clamp((t - t0) / 0.9), ang = -40 + (W.rnd(i + 81) - 0.5) * 30;
    const end = W.V(EX + (W.rnd(i + 83) - 0.5) * 480, EY - ES * 0.93 + Math.abs(W.rnd(i + 83) - 0.5) * 120, 120), start = end.clone().add(new W.THREE_V(-Math.sin(ang * Math.PI / 180) * 7, 7, 0));
    W.meteors.set(i, {pos: start.clone().lerp(end, easeInOut(u)), r: 16 + 8 * W.rnd(i + 85), ang, tail: 1 - u, t: t * 2 + i, alpha: u > 0 && u < 1 ? 1 : 0});
    if (u >= 1) hits.push(end);
  }
  W.goldDust.set({pts: Array.from({length: 60}, (_, i) => hits.length ? hits[i % hits.length].clone().add(new W.THREE_V((W.rnd(i + 91) - 0.5) * 0.5, (W.rnd(i + 93) - 0.2) * 0.25, (W.rnd(i + 95) - 0.5) * 0.4)) : null),
    r: 7, alpha: hits.length ? 1 : 0});
  three(stage, t, ['earth'], [0, 10, [EX, 880], 1], a, {stars: 0.7});
  K.bigNumber(stage, '2억 년쯤 뒤', 540, 540, {alpha: win(t, pl.r19Years - 0.1, ctx.scene.end - 0.4) * a, sub: '지구가 생기고 나서'});
  K.tagBox(stage, '운석이 금을 실어 옴', 540, 1180, {alpha: win(t, pl.r19Carry - 0.3, ctx.scene.end - 0.4) * a, color: PAL.gold});
  bottomNote(stage, '실제보다 빠르게', a * (1 - win(t, pl.r19Carry - 0.5, ctx.scene.end + 1)));
}

// ---------------------------------------------------------------------------------------------------
// myth — 보통 초신성은 중성자가 모자라 금을 많이 못 만든다 · 빠르게 도는 별의 드문 폭발 몫은 아직 따지는 중
// ---------------------------------------------------------------------------------------------------
function mythScene(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx), M = W.myth;
  K.headList(stage, t, [[pl.y20, '흔한 오해', '보통 초신성에서 금?'], [pl.y21, '아직 연구 중', '빠르게 도는 별의 폭발']], a);
  M.starM.visible = false; M.blast.set({r: 0}); M.bh.visible = false; M.few.set({pts: [], alpha: 0}); M.spin.visible = false;
  if (t < pl.y21) {
    const k = prog(t, pl.y20Sn - 0.1, pl.y20Sn + 0.9);
    M.starM.visible = k < 0.9; M.starM.position.copy(W.V(540, 860, 0)); M.starM.scale.setScalar(1.3 * (1 - 0.5 * k)); M.sm.opacity = 1;
    if (k > 0) M.blast.set({pos: W.V(540, 860, -40), r: 60 + 300 * k, core: 0.35, color: '#FFC46A', coreColor: '#FFF2D0', gain: 1.3, alpha: 1 - 0.4 * k});
    M.few.set({pts: Array.from({length: 8}, (_, i) => W.V(540, 860, 0).add(ballPt(i, 8, 0, 0, 1).normalize().multiplyScalar((80 + 260 * k) * 0.01))), r: 14, alpha: fadeA(t, pl.y20Lack - 0.3)});
    three(stage, t, ['myth'], [0, 4, [540, 880], 1], a);
    K.tagBox(stage, '보통 초신성', 540, 1150, {alpha: win(t, pl.y20Sn, pl.y21 - 0.3) * a, color: PAL.warm});
    K.tagBox(stage, '중성자가 모자람 → 금이 조금', 540, 530, {alpha: win(t, pl.y20Lack, pl.y21 - 0.3) * a, color: PAL.neutron});
    return;
  }
  M.spin.visible = true; M.spin.position.copy(W.V(540, 880, 0)); M.spin.scale.setScalar(0.95); M.spin.rotation.set(0.25, t * 3.2, 0.12);
  M.jets.forEach(j => { j.scale.set(1, 0.6 + 0.4 * prog(t, pl.y21Rare - 0.4, pl.y21Rare + 0.6), 1); });
  three(stage, t, ['myth'], [0, 4, [540, 880], 1], a * fadeA(t, pl.y21, 0.35));
  K.tagBox(stage, '아주 빠르게 도는 별', 540, 1170, {alpha: win(t, pl.y21Spin - 0.2, ctx.scene.end - 0.4) * a, color: PAL.cool});
  K.tagBox(stage, '금을 얼마나 만드는지는 아직 연구 중', 540, 530, {alpha: win(t, pl.y21Debate - 0.4, ctx.scene.end - 0.4) * a, color: PAL.gold});
  bottomNote(stage, '모형', a);
}

// ---------------------------------------------------------------------------------------------------
// close — 금반지 + 맺음
// ---------------------------------------------------------------------------------------------------
function close(stage, t, _p, ctx) {
  const pl = P(ctx), a = fadeA(t, ctx.scene.start, 0.35); heroOff();
  ringSet(t, 1, {y: 960, size: 220, spin: t * 18});
  const g = win(t, pl.z22Swallow - 0.4, ctx.scene.end + 2, 0.6);
  W.hero.bits.set({pts: Array.from({length: 90}, (_, i) => { const ang = i / 90 * 6.283 + t * 0.6, d = 320 + 40 * Math.sin(i * 1.7 + t);
    return W.V(540 + Math.cos(ang) * d, 960 + Math.sin(ang) * d * 0.35, Math.sin(ang) * d * 0.6); }), r: 8, alpha: g});
  three(stage, t, ['hero'], [-6, 8, [540, 960], 1], a);
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
}

export const scenes = {hook, origin, essence, star, neutron, merger, earth: earthScene, meteor, myth: mythScene, close};
