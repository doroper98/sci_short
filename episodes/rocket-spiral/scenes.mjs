// 113 로켓 나선 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 2단이 돌며 알갱이를 내보내고, 알갱이는 곧게 날아가고, 그 자리들이 나선 무늬가 되고,
// 나선은 2단과 함께 하늘을 가로지르고, 높은 곳에만 닿는 햇빛에 빛난다.
// 무대는 모두 three.js(world3d.mjs): 산등성이 · 지구본 · 두 단 로켓 · 도는 2단 · 스프링클러 · 지구 그림자 단면도. 2D 는 글·이름표·선·계기만.
// 빛나는 것(lit · glowMat): 햇빛을 받은 얼음 알갱이(한색), 햇빛 줄·해가 진 경계·엔진 불꽃·공기 속에서 뜨거워지는 알갱이(난색). 나머지는 무광.
// 나선의 알갱이: samples/rocket-spiral/spiral.mjs 의 물리(2026-12-18 사용자가 고른 파티클 방식) — 곡선을 그리지 않고 알갱이마다 곧은 길을 계산한다.
// 시간 배율: hook 은 실제보다 빠르게(쪽지). sky 의 하늘 가로지르기는 실제 빠르기(초속 약 8 km, 고도 약 240 km). 나선이 자라는 빠르기는 모형.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {THREE} from '../../pipeline/render/three3d.mjs';
import {plan, SPIN, PUFF, MARK0, MARK_DT} from './plan.mjs';
import {P as SPP, particles, localPos, Splat, sky, rng} from './spiral.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, arrow, ring, circle, lit} from '../../pipeline/render/index.mjs';
import {createCanvas} from '../../pipeline/render/node_modules/@napi-rs/canvas/index.js';
const {PAL} = K;
const D2R = Math.PI / 180, TAU = Math.PI * 2;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.45}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => smooth((t - a) / d) * (1 - smooth((t - b) / d));
const NOTE_Y = 1236;
const bottomNote = (stage, s, a = 1) => K.note(stage, s, 540, NOTE_Y, {alpha: a});
/** 이 카메라로 세계 → 화면 투영(시야 자르기 없이 전체 화면 기준). 한 프레임에 한 번 만든다. */
function projector(cam) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const m = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), e = m.elements;
  return (x, y, z) => { const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    return [((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * 0.5 + 0.5) * 1080, (1 - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / w * 0.5 + 0.5)) * 1920, w]; };
}
function dashed(c, pts, col, w = 3, a = 1, dash = [10, 9]) { if (a <= 0.01 || pts.length < 2) return; withAlpha(c, a, () => line(c, pts, col, w, {dash})); }

// ---------------------------------------------------------------------------------------------------
// 하늘(땅 시점 바탕): 해 뜨기 약 1시간 전 — 동쪽 아래가 조금 밝고 희미한 별. 별은 하늘에 붙어 있다(카메라를 돌리지 않는다).
// ---------------------------------------------------------------------------------------------------
const SKY = createCanvas(1080, 1920); sky(SKY.getContext('2d'), 1080, 1920);
const GL = particles({...SPP, duration: 30});                 // 땅 시점·지구본·정면 모형이 같이 쓰는 알갱이(시드 고정)
const SPL = new Splat(1080, 1920, createCanvas);
let gProj = projector(W.groundCam), F_G = 960 / Math.tan(W.G.vfov_deg / 2 * D2R), gCam = W.groundCam;
const G_DEFAULT = {proj: gProj, f: F_G, cam: W.groundCam};
/** 땅 시점 카메라를 바꾼다(hook 의 당겨 보기). null 이면 기본(고각 42°, 세로 화각 62°). */
function useGroundCam(cam) {
  if (!cam) { gProj = G_DEFAULT.proj; F_G = G_DEFAULT.f; gCam = G_DEFAULT.cam; return; }
  gProj = projector(cam); F_G = 960 / Math.tan(cam.fov / 2 * D2R); gCam = cam;
}
const HOOK_CAM = new THREE.PerspectiveCamera(62, 1080 / 1920, 0.5, 5000);

/** 땅 시점 나선: 모형 시각 tp, 길 위의 자리 q(0..1). 2단 자리(화면)를 돌려준다. */
function groundSpiral(stage, tp, q, a = 1, flux = 1, scale = W.G.scale_km) {
  SPL.clear();
  const c = W.groundCenter(q);
  for (const pt of GL.list) {
    const r = localPos(pt, tp); if (!r) { if (pt.tau > tp) break; continue; }
    const wp = W.groundWorld(r.l, c, W.groundBasis, scale), [sx, sy, depth] = gProj(wp[0], wp[1], wp[2]);
    if (depth < 1 || sx < -60 || sx > 1140 || sy < -60 || sy > 1980) continue;
    const dist = Math.hypot(wp[0], wp[1], wp[2]), elev = Math.asin(wp[1] / dist) / D2R;
    const air = 0.45 + 0.55 * smooth((elev - 8) / 14);
    const sig = r.size * scale * F_G / depth * 0.6;
    SPL.add(sx, sy, sig, r.b * W.G.flux * flux * air * (W.G.dref_km / dist) ** 2 * (1 + 0.6 * Math.min(1, sig / 3)));
  }
  const [cx, cy] = gProj(c[0], c[1], c[2]);
  SPL.add(cx, cy, 1.3, 9 * flux);                     // 햇빛을 받은 2단(멀어서 점으로 보인다)
  const layer = SPL.toLayer(), ctx = stage.ctx;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  lit(stage, k => { k.save(); k.globalAlpha = a; k.drawImage(layer, 0, 0); k.restore(); }, {gain: 0.6});
  ctx.restore();
  return [cx, cy];
}
/** 땅 시점 한 컷: 하늘 + 나선 + 3D 산등성이. */
function groundView(stage, tp, q, o = {}) {
  stage.ctx.drawImage(SKY, 0, 0);
  const at = groundSpiral(stage, tp, q, o.alpha ?? 1, o.flux ?? 1, o.scale);
  if (gCam === W.groundCam) W.drawGround(stage); else W.drawGround(stage, {camera: gCam});
  return at;
}
const groundAt = q => { const c = W.groundCenter(q); return gProj(c[0], c[1], c[2]); };

// ---------------------------------------------------------------------------------------------------
// 정면(2단을 따라가며 본) 나선: 도는 2단 + 노즐에서 나온 알갱이. 회전면 = 화면.
// ---------------------------------------------------------------------------------------------------
const FS = new Splat(1080, 1040, createCanvas);            // 화면 y 280~1320 띠
const FS_Y0 = 280;
const NOZ = 2.55;                                          // 회전 가운데(몸통 가운데)에서 노즐 끝까지(2단 지름 단위)
/** 도는 2단을 그 각도(내보내는 쪽 θ, 라디안)로 놓는다. C = 화면 가운데, sc = 2단 지름(px). */
function placeTumbler(C, th, sc, o = {}) {
  const phi = th + Math.PI / 2, u = [-Math.sin(phi), Math.cos(phi)];          // 2단의 머리 쪽(세계, y 위)
  const pos = W.V(C[0], C[1], 0);                                              // 회전 가운데 = 몸통 가운데(노즐 밑동에서 1.3 지름 위)
  pos.x -= u[0] * 1.3 * sc * 0.01; pos.y -= u[1] * 1.3 * sc * 0.01;
  W.tumbler.set({pos, scale: sc, rot: [0, o.roll ?? 0, phi / D2R], flame: 0, glass: 0});
}
/** 정면 나선의 알갱이를 화면에 찍는다. pts: [{x, y, b, s}] (화면 px). col: 색. */
function splatFace(stage, pts, a = 1, col = null, gainK = 1.4) {
  FS.clear(); if (col) FS.col = col;
  for (const q of pts) FS.add(q.x, q.y - FS_Y0, q.s, q.b);
  const layer = FS.toLayer(gainK), ctx = stage.ctx;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  lit(stage, k => { k.save(); k.globalAlpha = a; k.drawImage(layer, 0, FS_Y0); k.restore(); }, {gain: 0.55});
  ctx.restore();
  FS.col = [0.62, 0.82, 1.0];
}
/** spiral.mjs 의 알갱이(GL)를 정면으로: 2단 틀에서 노즐 끝부터 곧게. k = px/모형 단위. proj = 화면 자 무대 투영. */
function faceSpiral(stage, tp, C, k, proj, o = {}) {
  const out = [], a0 = NOZ * (o.sc ?? 40);
  for (const pt of GL.list) {
    const r = localPos(pt, tp); if (!r) { if (pt.tau > tp) break; continue; }
    const x = C[0] + pt.d[0] * a0 + r.l[0] * k, y = C[1] - (pt.d[1] * a0 + r.l[1] * k);
    const [sx, sy] = proj(...W.V(x, y, r.l[2] * k).toArray());
    out.push({x: sx, y: sy, b: r.b * (o.flux ?? 1.2), s: Math.max(0.8, r.size * k * 0.55)});
  }
  splatFace(stage, out, o.alpha ?? 1);
}
const pxProj = () => projector(W.pxCam);

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 땅에서 올려다본 하늘의 나선(0초 = 썸네일) → 돌며 커지고 하늘을 가로지른다(실제보다 빠르게)
// ---------------------------------------------------------------------------------------------------
const HOOK = {q0: 0.45, tp0: 8.0, tpRate: 1.2, qRate: 0.06, scale: 15, fov0: 18, flux: 1.5};
function hook(stage, t, p, ctx) {
  const pl = P(ctx);
  // 카메라: 0초엔 나선에 다가가 화면을 채우고(썸네일), 0.1~2.3초에 물러나 새벽하늘 전체(산등성이까지)를 보인다 — 결과 먼저, 그다음 '어디의 하늘인가'
  const q = HOOK.q0 + HOOK.qRate * t, z = 1 - (1 - clamp((t - 0.05) / 2.1)) ** 2.2, c = W.groundCenter(q), n = Math.hypot(...c);
  const base = [Math.cos(W.G.pitch_deg * D2R), Math.sin(W.G.pitch_deg * D2R), 0], dir = [0, 1, 2].map(i => lerp(c[i] / n, base[i], z));
  HOOK_CAM.fov = lerp(HOOK.fov0, W.G.vfov_deg, z); HOOK_CAM.position.set(0, 0, 0); HOOK_CAM.up.set(0, 1, 0); HOOK_CAM.lookAt(...dir);
  HOOK_CAM.updateProjectionMatrix(); HOOK_CAM.updateMatrixWorld(true);
  useGroundCam(HOOK_CAM);
  groundView(stage, HOOK.tp0 + HOOK.tpRate * t, q, {scale: HOOK.scale, flux: HOOK.flux});
  useGroundCam(null);
  bottomNote(stage, '설명 모형 · 실제보다 빠르게 돌려 봄', win(t, 0.6, ctx.scene.end - 0.4));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 지구본: s02 하와이 하늘의 나선(05:50) / s03 두 시간 앞으로 — 캘리포니아 발사, 2단이 지구를 돌아 하와이 쪽으로 / s04 켁 천문대
// 2단의 길은 설명 모형(경사 약 100°, 한 바퀴 약 90분의 원 궤도를 지구 자전과 함께 계산) — 실제 궤도 자료가 아니다(쪽지).
// ---------------------------------------------------------------------------------------------------
const TRACK = (() => {   // [분, 위도, 경도]
  const inc = 100 * D2R, per = 90, s = Math.sin(34.6 * D2R) / Math.sin(inc), u0 = Math.PI - Math.asin(s);
  const Om = -120.6 * D2R - Math.atan2(Math.cos(inc) * Math.sin(u0), Math.cos(u0)), out = [];
  for (let m = 0; m <= 96; m += 1.5) { const u = u0 + TAU * m / per, lat = Math.asin(Math.sin(inc) * Math.sin(u));
    let lon = Om + Math.atan2(Math.cos(inc) * Math.sin(u), Math.cos(u)) - TAU * m / (23.934 * 60); lon = ((lon / D2R + 540) % 360) - 180;
    out.push([m, lat / D2R, lon]); }
  return out;
})();
const TRACK_PTS = TRACK.map(([, la, lo]) => [la, lo, 1.025]);
const TRACK_END = TRACK[TRACK.length - 1];     // 하와이 동쪽 하늘(설명 모형)
const MINI = new Splat(300, 300, createCanvas);
/** 작은 나선(지구본·사례 카드 위): 정면 모형을 줄여 찍는다. */
function miniSpiral(stage, x, y, size, tp, a = 1, rot = 0, squash = 0.8) {
  if (a <= 0.01) return;
  MINI.clear(); const k = size / 2 / 7.5, cr = Math.cos(rot), sr = Math.sin(rot);
  for (const pt of GL.list) {
    const r = localPos(pt, tp); if (!r) { if (pt.tau > tp) break; continue; }
    const lx = r.l[0] * k, ly = -r.l[1] * k * squash;
    MINI.add(150 + lx * cr - ly * sr, 150 + lx * sr + ly * cr, Math.max(0.7, r.size * k * 0.5), r.b * 0.8);
  }
  MINI.add(150, 150, 1.2, 4);
  const L = MINI.toLayer(), ctx = stage.ctx;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  lit(stage, kk => { kk.save(); kk.globalAlpha = a; kk.drawImage(L, x - 150, y - 150); kk.restore(); }, {gain: 0.5});
  ctx.restore();
}
const hhmm = m => { const h = Math.floor(m / 60), mm = Math.floor(m % 60); return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };
/** 시계(하와이 시각) — 계기. m = 하와이 시각(자정부터 분). */
function clock(stage, m, x, y, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  K.unlitRect(stage, x - 120, y - 62, 240, 120, 1);
  withAlpha(c, a, () => {
    rect(c, x - 120, y - 62, 240, 120, 14, rgba('#141416', 0.86), rgba(PAL.border, 0.95), 2);
    stage.text('하와이 시각', x, y - 22, {size: 26, weight: 500, color: PAL.muted, align: 'center'});
    stage.text(hhmm(m), x, y + 38, {role: 'display', size: 56, weight: 700, color: PAL.ink, align: 'center'});
  });
}
function origin(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, E = W.earth;
  // 시계: s02 05:50 → s03 '두 시간쯤'에 04:00 으로 되감고, '발싸'부터 다시 05:50 까지(2단이 지구를 도는 동안)
  const rew = prog(t, pl.o3Two - 0.1, pl.o3Two + 0.8), run = prog(t, pl.o3Launch + 0.2, pl.o4Keck + 0.7);
  const m = 350 - 110 * rew + 110 * run;                  // 05:50 = 350분, 04:00 = 240분
  E.setSunUTC(m / 60 + 10);
  // 카메라: 북태평양(하와이와 캘리포니아가 함께) → s04 길이 닿은 뒤 하와이로 다가간다
  const zq = prog(t, pl.o4Keck + 0.5, pl.o4Upper + 0.2);
  E.center(lerp(25, 20.6, zq), lerp(-140, -155.5, zq)); W.aimGlobe(830, lerp(0.74, 2.3, zq));
  E.setTrack(0, TRACK_PTS, run, 0.85 * (1 - 0.8 * zq));
  W.drawGlobe(stage);
  K.headList(stage, t, [[0, '2026년 12월 11일 새벽', '하와이 하늘의 나선'], [pl.o3 - 0.2, '두 시간쯤 앞서', '캘리포니아에서 로켓 발사'], [pl.o4 - 0.2, '하와이 · 마우나케아', '켁 천문대의 설명']]);
  const P2 = ([la, lo, r = 1]) => E.screen(la, lo, r);
  // 하와이 동쪽 하늘의 나선(작게): s02 동안, 그리고 2단의 길이 그 자리에 닿은 뒤
  const sp = P2([TRACK_END[1], TRACK_END[2], 1.025]);
  const aSp = Math.max(win(t, pl.o2Dawn - 0.6, pl.o3Two + 0.2), fadeA(t, pl.o4Keck + 0.6, 0.5));
  miniSpiral(stage, sp[0], sp[1], lerp(120, 240, zq), Math.min(6.5, 3.5 + (t - pl.o2) * 0.3), aSp, -0.4);
  // 이름표: 섬(s02, s04 다가간 뒤), 캘리포니아(s03)
  const oa = P2([21.45, -157.95]), ma = P2([20.8, -156.3]), mk = P2([19.82, -155.47]), ca = P2([34.6, -120.6]);
  const lab = (s, at, dx, dy, a, col) => { if (a <= 0.01) return; const y = Math.max(440, Math.min(1180, at[1] + dy));
    withAlpha(c, a, () => line(c, [[at[0], at[1]], [at[0] + dx * 0.8, lerp(at[1], y, 0.8)]], PAL.line, 2)); K.tagBox(stage, s, Math.max(110, Math.min(970, at[0] + dx)), y, {alpha: a, size: 26, color: col}); };
  const aIs = Math.max(win(t, pl.o2Oahu, pl.o3Two - 0.1), fadeA(t, pl.o4Upper + 0.2));
  lab('오아후', oa, -150, -70, fadeA(t, pl.o2Oahu) * aIs);
  lab('마우이', ma, 130, -90, fadeA(t, pl.o2Maui) * aIs);
  lab('캘리포니아', ca, 60, -100, win(t, pl.o3Cal, pl.o4Keck + 0.4));
  // 발사: 캘리포니아에 난색 고리가 커졌다 줄어든다(봉우리 = 발사 소리 시각)
  const lb = Math.exp(-(((t - pl.o3Launch) / 0.35) ** 2)), aL = fadeA(t, pl.o3Cal - 0.2) * (1 - fadeA(t, pl.o4Keck + 0.4));
  if (aL > 0.01) withAlpha(c, aL, () => { circle(c, ca[0], ca[1], 8, PAL.warmHi); ring(c, ca[0], ca[1], 14 + 30 * lb, rgba(PAL.warm, 0.4 + 0.6 * lb), 3); });
  // 2단 자리(길의 끝, 난색 고리)
  if (run > 0.01 && run < 0.999) { const i = Math.min(TRACK.length - 1, Math.round(run * (TRACK.length - 1)));
    if (E.facing(TRACK[i][1], TRACK[i][2]) > 0.05) { const s2 = P2([TRACK[i][1], TRACK[i][2], 1.025]); K.tracer(c, s2[0], s2[1], 13, 1); } }
  K.tagBox(stage, '2단이 지구를 돌아', 540, 1150, {alpha: win(t, pl.o3Launch + 0.8, pl.o4Keck + 0.6), size: 28, color: PAL.warm});
  bottomNote(stage, '2단의 길은 설명 모형(지구를 한 바퀴쯤 돈 그림) · 실제 궤도 자료 아님', win(t, pl.o3Launch + 0.3, pl.o4Upper));
  clock(stage, m, 940, 478, win(t, pl.o2Dawn - 0.3, pl.o4Upper));
  // s04 켁 천문대: 마우나케아 표시 + 설명
  const aK = fadeA(t, pl.o4Keck, 0.4);
  if (aK > 0.01) {
    withAlpha(c, aK, () => { circle(c, mk[0], mk[1], 7, PAL.warmHi); ring(c, mk[0], mk[1], 14, PAL.warm, 3); });
    lab('켁 천문대(마우나케아)', mk, -40, 140, aK);
    K.tagBox(stage, '위쪽 단이 남은 연료를 버린 흔적', 540, 1150, {alpha: fadeA(t, pl.o4Dump - 0.3), size: 32, color: PAL.cool});
  }
}

// ---------------------------------------------------------------------------------------------------
// stage — 두 단 로켓: s05 1단 분리 → 2단 점화 → 덮개 열림 → 위성 / s06 2단이 돌아서 엔진을 다시 켜고 바다로 떨어지는 길
//         s07 탱크 속 남은 연료를 내보냄 → 진공에서 끓으며 식어 얼음 알갱이
// ---------------------------------------------------------------------------------------------------
const ROCK = {x: 470, y: 800, sc: 44, tilt: -68};
const LIMB = {c: [540, 1150 + 4200, -300], R: 4200};
function limbSet() { W.limb.position.copy(W.V(...LIMB.c)); W.limb.scale.setScalar(LIMB.R * 0.01); }
/** 화면 자 무대의 큰 구(지구 가장자리)의 윗선 y(화면 x 에서) — 광선과 구의 교차로 찾는다(그 프레임의 카메라). */
/** 한 프레임 안에서 x 마다 다시 찾지 않게 표로 만들어 둔다(카메라·구가 그대로인 동안). */
function limbTable(center = LIMB.c) {
  const tab = []; for (let x = -16; x <= 1096; x += 16) tab.push(limbTop(x, center));
  return x => { const u = (clamp(x, -16, 1096) + 16) / 16, i = Math.min(tab.length - 2, Math.floor(u)); return lerp(tab[i], tab[i + 1], u - i); };
}
function limbTop(x, center = LIMB.c) {
  const cam = W.pxCam.clone(); cam.clearViewOffset(); cam.aspect = 1080 / 1920; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const C = W.V(...center), R = LIMB.R * 0.01, ray = new THREE.Raycaster();
  const hit = y => { ray.setFromCamera(new THREE.Vector2(x / 540 - 1, 1 - y / 960), cam); const o = ray.ray.origin, d = ray.ray.direction, oc = o.clone().sub(C), b = oc.dot(d), cc = oc.lengthSq() - R * R; return b * b - cc > 0; };
  let lo = 300, hi = 1919; if (!hit(hi)) return 1920;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (hit(m)) hi = m; else lo = m; }
  return hi;
}
function stageScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, S2 = W.second;
  K.headList(stage, t, [[0, '로켓은 보통 두 단', '위쪽의 2단이 위성을 궤도로'], [pl.s6 - 0.2, '일을 마친 2단', '다시 켠 엔진 · 바다로'], [pl.s7 - 0.2, '탱크에 남은 연료', '진공에서 끓으며 식어 얼음 알갱이']]);
  limbSet(); W.show('rocket');
  // 2단의 자세: s05 위로 비스듬히 날아감 → s06 뒤로 돌아섬(노즐이 앞으로)
  const flipS = Math.max(pl.s6Done + 0.2, pl.s6Engine - 0.9), flip = prog(t, flipS, flipS + 1.0);
  const z7a = prog(t, pl.s7 - 0.4, pl.s7 + 0.9);
  const tilt = ROCK.tilt + 180 * flip - 24 * z7a, drift = (Math.min(t, pl.s7) - pl.s5) * 16;
  const z7 = prog(t, pl.s7 - 0.4, pl.s7 + 0.9);
  const pos = W.V(ROCK.x + drift * (1 - z7 * 0.0), ROCK.y, 0);
  const burn1 = win(t, pl.s5Upper + 0.15, pl.s5Push + 1.0, 0.25), burn2 = win(t, pl.s6Slow, pl.s6Slow + 1.6, 0.2);
  const level = 1 - 0.85 * prog(t, pl.s7Vent, pl.s7Vent + 3.2);
  S2.set({pos, scale: ROCK.sc, rot: [0, 25, tilt], flame: Math.max(burn1, burn2) * (0.85 + 0.15 * Math.sin(t * 40)), glass: t > pl.s7Tank - 0.3 ? 1 : 0, level});
  // 1단: '위쪽의'에 떨어져 뒤로 처진다
  const sepT = Math.max(0, t - pl.s5Upper);
  W.first.g.visible = t < pl.s6; W.first.g.position.set(0.25 * sepT * sepT * 0.6, -(0.5 * sepT + 0.9 * sepT * sepT), 0); W.first.g.rotation.set(0, 0, 0.06 * sepT);
  // 덮개·위성
  const op = prog(t, pl.s5Sat - 0.1, pl.s5Sat + 0.9), rel = Math.max(0, t - pl.s5Push - 0.3);
  const Y = W.payload; Y.g.visible = t < pl.s6Done + 0.6;
  Y.h1.rotation.set(0, 0, -0.9 * op); Y.h1.position.set(0.9 * op, -0.2 * op, 0); Y.h2.rotation.set(0, 0, 0.9 * op); Y.h2.position.set(-0.9 * op, -0.2 * op, 0);
  Y.h1.visible = Y.h2.visible = op < 0.999 || t < pl.s5Sat + 1.6;
  if (op >= 0.999) { const fq = Math.min(1, (t - pl.s5Sat - 0.9) / 0.7); Y.h1.position.x += 1.5 * fq; Y.h2.position.x -= 1.5 * fq; Y.h1.position.y -= 1.0 * fq; Y.h2.position.y -= 1.0 * fq; }
  Y.sat.position.set(0, 0.6 + 0.8 * rel + 0.5 * rel * rel, 0);
  // 카메라: s07 에 2단으로 다가간다
  const piv = [lerp(560, ROCK.x + drift, z7), lerp(860, ROCK.y, z7)], scr = [lerp(560, 560, z7), lerp(860, 840, z7)];
  W.limb.visible = z7 < 0.5;      // 다가가면 지구 가장자리는 화면 밖(아래)으로
  W.aim(lerp(-14, -18, z7), lerp(6, 8, z7), piv, lerp(1, 2.8, z7), scr);
  if (W.limb.visible) W.drawLimb(stage);
  W.drawPx(stage, {rect: [0, 280, 1080, 1000]});
  const proj = pxProj();
  // 이름표(s05)
  const at = (x, y, z = 0) => { const v = S2.at(x, y, z); return proj(v.x, v.y, v.z); };
  const aS5 = 1 - smooth((t - pl.s6 + 0.2) / 0.4);
  if (aS5 > 0.01) {
    const p2 = at(0.6, 1.5), p1 = (() => { const v = W.first.g.localToWorld(new THREE.Vector3(0.6, -4.4, 0)); return proj(v.x, v.y, v.z); })();
    const a2 = fadeA(t, pl.s5Two) * aS5, a1 = fadeA(t, pl.s5Two) * aS5 * (1 - smooth((t - pl.s5Upper - 0.8) / 0.5));
    if (a1 > 0.01) { withAlpha(c, a1, () => line(c, [[p1[0], p1[1]], [p1[0] + 40, p1[1] + 120]], PAL.line, 2)); K.tagBox(stage, '1단', p1[0] + 40, p1[1] + 150, {alpha: a1}); }
    if (a2 > 0.01) { withAlpha(c, a2, () => line(c, [[p2[0], p2[1]], [p2[0] + 30, p2[1] + 150]], PAL.line, 2)); K.tagBox(stage, '2단', p2[0] + 30, p2[1] + 180, {alpha: a2, color: PAL.warm}); }
    const ps = (() => { const v = Y.sat.localToWorld(new THREE.Vector3(0, 0.5, 0)); return proj(v.x, v.y, v.z); })();
    K.tagBox(stage, '위성', ps[0] + 10, ps[1] - 90, {alpha: fadeA(t, pl.s5Sat + 0.4) * aS5});
  }
  // s06: 궤도(잔상) vs 바다로 내려가는 길 — 지구 가장자리 윗선에서 높이를 재어 그린다
  const a6 = win(t, pl.s6Slow - 0.2, pl.s7 - 0.3);
  if (a6 > 0.01) {
    const LT = limbTable(), nose = at(0, 1.5), h0 = LT(nose[0]) - nose[1];
    const orbit = [], down = [], xEnd = 1010, dq = prog(t, pl.s6Sea - 0.4, pl.s6Down + 0.6);
    for (let x = nose[0]; x <= 1060; x += 12) orbit.push([x, LT(x) - h0]);
    for (let x = nose[0]; x <= lerp(nose[0], xEnd, dq); x += 10) { const s = (x - nose[0]) / (xEnd - nose[0]); down.push([x, LT(x) - h0 * (1 - s * s)]); }
    dashed(c, orbit, PAL.grey, 3, a6 * 0.8, [8, 10]);
    if (orbit.length > 3) K.note(stage, '그대로 두면: 궤도', orbit[Math.min(orbit.length - 1, 18)][0] + 40, orbit[Math.min(orbit.length - 1, 18)][1] - 24, {alpha: a6, color: PAL.muted});
    if (down.length > 1) { withAlpha(c, a6, () => line(c, down, PAL.coolHi, 4)); }
    if (dq > 0.98) { const e = down[down.length - 1]; K.tagBox(stage, '사람이 없는 바다', Math.min(900, e[0] - 60), e[1] + 60, {alpha: a6 * fadeA(t, pl.s6Down), size: 26}); }
  }
  // s07: 탱크 속 연료 → 노즐 밖으로 → 끓음 → 식음 → 얼음 알갱이
  if (t > pl.s7Tank - 0.3) s7Particles(stage, t, pl, at, proj);
  bottomNote(stage, '그림 · 크기와 모양은 설명용', win(t, pl.s5 + 0.5, pl.s6Sea - 0.4));
}
const VENT = (() => { const R = rng(71), out = []; for (let i = 0; i < 260; i++) out.push({tau: i / 80, sp: (R.u() - 0.5) * 0.7, v: 0.8 + 0.5 * R.u(), j: [R.g(), R.g()], s: 0.7 + 0.6 * R.u()}); return out; })();
function s7Particles(stage, t, pl, at, proj) {
  const c = stage.ctx, T0 = pl.s7Vent, cool = prog(t, pl.s7Cool, pl.s7Freeze + 0.4), boil = prog(t, pl.s7Boil - 0.1, pl.s7Boil + 0.6);
  const tip = at(0, -1.25), back = at(0, -3.0), dx = back[0] - tip[0], dy = back[1] - tip[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
  const wet = [], ice = [];
  for (const q of VENT) {
    const age = t - T0 - q.tau; if (age < 0) continue;
    const ang = Math.atan2(uy, ux) + q.sp, d = 95 * q.v * age;
    const x = tip[0] + Math.cos(ang) * d + q.j[0] * 6 * Math.sqrt(age), y = tip[1] + Math.sin(ang) * d + q.j[1] * 6 * Math.sqrt(age);
    if (x < -20 || x > 1100 || y < 280 || y > 1240) continue;
    const s = (1 - 0.45 * boil) * 5.5 * q.s;
    wet.push([x, y, s]); if (boil > 0.3) wet.push([x + q.j[1] * 7 * boil, y - q.j[0] * 7 * boil, s * 0.7]);
  }
  // 젖은(아직 액체) 알갱이: 무광 회갈색 / 얼음: 햇빛에 비친 한색 빛(lit)
  withAlpha(c, 1 - cool, () => { for (const [x, y, s] of wet) circle(c, x, y, s, '#B7AA95'); });
  if (cool > 0.01) {
    FS.clear(); for (const [x, y, s] of wet) FS.add(x, y - FS_Y0, s * 0.7, 5.0);
    const L = FS.toLayer(1.2); c.save(); c.globalCompositeOperation = 'lighter';
    lit(stage, k => { k.save(); k.globalAlpha = cool; k.drawImage(L, 0, FS_Y0); k.restore(); }, {gain: 0.55}); c.restore();
  }
  // 계기: 온도(위가 따뜻함) — 끓을 때 그대로, 식으며 내려간다(숫자 없음)
  const ga = fadeA(t, pl.s7Vent - 0.2);
  const lvl = 0.7 - 0.6 * cool;
  if (ga > 0.01) withAlpha(c, ga, () => {
    const x = 980, y0 = 1170, h = 330; rect(c, x - 18, y0 - h, 36, h, 18, rgba('#141416', 0.86), rgba(PAL.border, 0.95), 2);
    rect(c, x - 10, y0 - h * lvl - 2, 20, h * lvl - 6, 10, cool > 0.5 ? PAL.cool : PAL.warm);
    stage.text('온도', x, y0 + 44, {size: 28, weight: 700, color: PAL.ink, align: 'center'});
  });
  K.tagBox(stage, '남은 연료', 540, 520, {alpha: win(t, pl.s7Tank, pl.s7Boil), size: 28});
  K.tagBox(stage, '진공에서 끓음', 540, 520, {alpha: win(t, pl.s7Boil, pl.s7Cool + 0.1), size: 28, color: PAL.warm});
  K.tagBox(stage, '식어 얼어붙음', 540, 520, {alpha: win(t, pl.s7Cool + 0.1, pl.s7Ice), size: 28, color: PAL.cool});
  K.tagBox(stage, '아주 작은 얼음 알갱이', 540, 520, {alpha: fadeA(t, pl.s7Ice) * (1 - smooth((t - pl.s7End - 0.6) / 0.3)), size: 30, color: PAL.cool});
  bottomNote(stage, '설명 모형 · 실제 알갱이는 눈에 보이지 않을 만큼 작다', win(t, pl.s7Vent + 0.4, pl.s7End + 0.6));
}

// ---------------------------------------------------------------------------------------------------
// essence — 핵심: 돌고 있는 2단이 곧게 날아가는 얼음 알갱이를 뿌려 그린 무늬(2단을 따라가며 본 정면)
// ---------------------------------------------------------------------------------------------------
const FACE = {C: [540, 800], k: 62, sc: 40};
const W_ROT = TAU * SPP.omega_rev_per_s;
function faceStage(stage, tp, o = {}) {
  W.show('tumble');
  placeTumbler(FACE.C, W_ROT * tp, FACE.sc);
  W.aim(o.yaw ?? 6, o.pitch ?? 4, FACE.C, 1);
  W.drawPx(stage, {rect: [0, 280, 1080, 1000]});
}
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, tp = 0.4 + (t - pl.e8) * 1.25;
  K.headList(stage, t, [[0, '나선의 정체', '돌고 있는 2단이 뿌린 알갱이']]);
  faceStage(stage, tp);
  const proj = pxProj();
  faceSpiral(stage, tp, FACE.C, FACE.k, proj, {sc: FACE.sc});
  // '곧게': 알갱이 하나를 골라 그 곧은 길(노즐 끝 → 지금 자리 → 앞으로)을 점선으로
  const aT = win(t, pl.e8Straight - 0.1, pl.e8Pattern - 0.2);
  if (aT > 0.01) {
    const tau = (pl.e8Straight - 1.3 - pl.e8) * 1.25 + 0.4, th = W_ROT * tau, age = tp - tau, d = [Math.cos(th), -Math.sin(th)];
    const a0 = NOZ * FACE.sc, r1 = a0 + age * FACE.k, r2 = r1 + 260;
    const P0 = [FACE.C[0] + d[0] * a0, FACE.C[1] + d[1] * a0], P1 = [FACE.C[0] + d[0] * r1, FACE.C[1] + d[1] * r1], P2 = [FACE.C[0] + d[0] * r2, FACE.C[1] + d[1] * r2];
    withAlpha(c, aT, () => { line(c, [P0, P1], PAL.warmHi, 3, {dash: [10, 8]}); arrow(c, P1, P2, rgba(PAL.warmHi, 0.7), 3, {dash: [10, 8]}); });
    K.tracer(c, P1[0], P1[1], 16, aT);
    K.tagBox(stage, '알갱이 하나는 곧게', 540, 1150, {alpha: aT, color: PAL.warm});
  }
  K.tagBox(stage, '돌고 있는 2단', 540, 520, {alpha: win(t, pl.e8Spin, pl.e8Straight + 0.6), color: PAL.warm});
  K.tagBox(stage, '나선 무늬 = 알갱이들의 지금 자리', 540, 1150, {alpha: fadeA(t, pl.e8Pattern - 0.2), color: PAL.cool, size: 30});
  bottomNote(stage, '2단을 따라가며 본 모습 · 설명 모형', win(t, ctx.scene.start + 0.3, ctx.scene.end - 0.3));
}

// ---------------------------------------------------------------------------------------------------
// spin — s09 내보내는 쪽이 쉬지 않고 바뀜(눈금) / s10 알갱이는 처음 받은 방향으로 곧게 / s11 먼저 나온 것은 멀리, 나중 것은 가까이 → 이으면 나선
// 이 장면의 알갱이는 한 번에 한 무더기(퍼프)씩 — 곧은 길이 잘 보이게 굵게 그린 모형.
// ---------------------------------------------------------------------------------------------------
const SP9 = {C: [540, 800], v: 70, a0: NOZ * 40, dt: 0.2};
const thSpin = (t, pl) => (SPIN.phase0_deg * D2R) + TAU * SPIN.rev_per_s * (t - pl.k9);
const CLUMP = (() => { const R = rng(9), o = []; for (let i = 0; i < 14; i++) o.push([R.g() * 0.05, R.g() * 4, R.g() * 4, 0.7 + 0.5 * R.u()]); return o; })();
function spinPuff(j, t, pl) {   // 번호 j 의 퍼프 하나(거리로 거르지 않음). 아직 나오지 않았으면 null
  const te = Math.min(t, pl.freeze), tau = pl.k9 - 0.4 + j * SP9.dt; if (tau > te) return null;
  const age = te - tau, th = thSpin(tau, pl), r = SP9.a0 + SP9.v * age;
  return {j, tau, th, r, x: SP9.C[0] + Math.cos(th) * r, y: SP9.C[1] - Math.sin(th) * r, age};
}
function spinPuffs(t, pl) {   // 지금(멈춘 때는 멈춘 시각) 하늘에 있는 퍼프들
  const out = [];
  for (let j = 0; ; j++) { const q = spinPuff(j, t, pl); if (!q) break; if (q.r > 520) continue; out.push(q); }
  return out;
}
// s10 에서 길을 그리는 퍼프 셋 — 번호를 한 번 정해 끝까지 같은 퍼프(프레임마다 다시 고르지 않음).
// 0.6초 간격으로 셋: 둘은 k10Push 전에 나왔고 하나는 창 안에서 노즐에서 나온다. 창(k10Push ~ k11First) 동안 셋 모두 r 520 안이고,
// 방향이 왼쪽 위 · 왼쪽 · 왼쪽 아래라 위쪽 머리글과 아래 이름표를 피한다(곧장 위로 가는 퍼프는 머리글을 지나므로 고르지 않음).
const spinPicks = pl => { const jLast = Math.floor((pl.k10Push - 0.1 - (pl.k9 - 0.4)) / SP9.dt); return [jLast - 4, jLast - 1, jLast + 2]; };
function spin(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, te = Math.min(t, pl.freeze);
  K.headList(stage, t, [[0, '2단의 몸통이 돈다', '내보내는 쪽이 계속 바뀜'], [pl.k10 - 0.2, '나온 알갱이는', '처음 받은 방향으로 곧게'], [pl.k11 - 0.2, '한 순간을 멈춰 보면', '먼저 나온 것은 멀리, 나중은 가까이']]);
  W.show('tumble');
  const th = thSpin(te, pl);
  placeTumbler(SP9.C, th, 40);
  W.aim(6, 4, SP9.C, 1); W.drawPx(stage, {rect: [0, 280, 1080, 1000]});
  const proj = pxProj(), pf = spinPuffs(t, pl), pts = [];
  for (const q of pf) for (const [dth, jx, jy, s] of CLUMP) {
    const x = SP9.C[0] + Math.cos(q.th + dth) * q.r + jx, y = SP9.C[1] - Math.sin(q.th + dth) * q.r + jy, [sx, sy] = proj(...W.V(x, y, 0).toArray());
    pts.push({x: sx, y: sy, b: 6.5 * Math.exp(-q.age / 12), s: 2.6 * s});
  }
  splatFace(stage, pts, 1, null, 1.3);
  // 계기: 내보내는 쪽을 가리키는 고리 눈금(12시 눈금이 지날 때 켜짐 = 소리)
  const aD = win(t, pl.k9 - 0.2, pl.k10 + 0.4);
  if (aD > 0.01) withAlpha(c, aD, () => {
    const R0 = 150, [cx, cy] = SP9.C;
    ring(c, cx, cy, R0, rgba(PAL.line, 0.35), 2);
    let flash = 0; for (const tt of pl.topPasses) flash = Math.max(flash, Math.exp(-(((t - tt) / 0.12) ** 2)));
    line(c, [[cx, cy - R0 - 14], [cx, cy - R0 + 14]], flash > 0.05 ? PAL.warmHi : PAL.grey, 4 + 4 * flash);
    if (flash > 0.02) ring(c, cx, cy - R0, 10 + 14 * flash, rgba(PAL.warmHi, flash), 3);
    arrow(c, [cx + Math.cos(th) * 48, cy - Math.sin(th) * 48], [cx + Math.cos(th) * (R0 - 6), cy - Math.sin(th) * (R0 - 6)], PAL.warm, 5);
  });
  K.tagBox(stage, '내보내는 쪽', 540, 1150, {alpha: win(t, pl.k9Out, pl.k10 - 0.1), color: PAL.warm});
  // s10: 퍼프 셋을 골라 곧은 길(점선) — 밀어 주는 것이 없으니 곧게. 소리 k_push 순간에 다 켜져 있게 0.4초 앞서 켠다
  const a10 = win(t, pl.k10Push - 0.4, pl.k11First - 0.1);
  if (a10 > 0.01) {
    const pick = spinPicks(pl).map(j => spinPuff(j, t, pl)).filter(Boolean);
    for (const q of pick) {
      const P0 = [SP9.C[0] + Math.cos(q.th) * SP9.a0, SP9.C[1] - Math.sin(q.th) * SP9.a0], ahead = Math.max(q.r, Math.min(470, q.r + 160)), P2 = [SP9.C[0] + Math.cos(q.th) * ahead, SP9.C[1] - Math.sin(q.th) * ahead];
      withAlpha(c, a10, () => { line(c, [P0, [q.x, q.y]], PAL.warmHi, 3, {dash: [10, 8]}); if (t >= pl.k10Straight) arrow(c, [q.x, q.y], P2, rgba(PAL.warmHi, 0.75), 3, {dash: [10, 8]}); });
      K.tracer(c, q.x, q.y, 15, a10);
    }
    K.tagBox(stage, '더 밀어 주는 것이 없다 → 곧게', 660, 1150, {alpha: a10 * fadeA(t, pl.k10Push + 0.2), color: PAL.warm});
  }
  // s11: 번호 표시(먼저 = 1, 멀리) … 이으면 나선
  const a11 = fadeA(t, pl.freeze, 0.3);
  if (a11 > 0.01) {
    const frozen = spinPuffs(pl.freeze, pl).filter(q => q.r < 450), n = frozen.length;
    const idx = [0, 1, 2, 3, 4, 5].map(k => frozen[Math.round((n - 1) * (k / 5) * 0.92)]).filter(Boolean);   // 먼저(멀리) → 나중(가까이)
    idx.forEach((q, k) => {
      const tk = pl.marks[k]; if (t < tk - 0.15) return;
      const pop = Math.exp(-(((t - tk) / 0.12) ** 2)), aM = fadeA(t, tk - 0.15, 0.15);
      withAlpha(c, aM, () => { circle(c, q.x, q.y, 20 + 6 * pop, rgba('#141416', 0.85)); ring(c, q.x, q.y, 20 + 6 * pop, k === 0 ? PAL.warmHi : PAL.line, 3); stage.text(String(k + 1), q.x, q.y + 9, {size: 26, weight: 700, color: PAL.ink, align: 'center'}); });
    });
    K.tagBox(stage, '1 = 먼저 나온 알갱이(멀리)', 540, 1100, {alpha: win(t, pl.k11Far - 0.2, pl.k11Each), size: 28});
    K.tagBox(stage, '6 = 나중에 나온 알갱이(가까이)', 540, 1100, {alpha: win(t, pl.k11Near - 0.1, pl.k11Join - 0.1), size: 28});
    // 이으면 나선: 멈춘 퍼프 모두를 나온 순서로 잇는 점선
    const jq = prog(t, pl.k11Join - 0.1, pl.k11Spiral + 0.4);
    if (jq > 0.01) { const pts2 = frozen.slice().reverse().map(q => [q.x, q.y]); const m = Math.max(2, Math.round(pts2.length * jq)); withAlpha(c, 1, () => line(c, pts2.slice(0, m), PAL.coolHi, 4, {dash: [12, 8]})); }
    K.tagBox(stage, '이으면 나선', 540, 1100, {alpha: fadeA(t, pl.k11Spiral - 0.1), color: PAL.cool, size: 32});
  }
  bottomNote(stage, a11 > 0.5 ? '한 순간을 멈춘 그림 · 2단을 따라가며 본 설명 모형' : '2단을 따라가며 본 모습 · 도는 빠르기는 설명 모형', 1 - smooth((t - ctx.scene.end + 0.3) / 0.3));
}

// ---------------------------------------------------------------------------------------------------
// sprinkler — s12 비유: 도는 스프링클러를 위에서 보면 물줄기는 휘어 보여도 물방울 하나하나는 곧게
//             s13 켁 천문대: 점무늬 = 돌며 뿜었다 멈추기를 되풀이한 자국(정면 2단, 뿜을 때마다 톡)
// ---------------------------------------------------------------------------------------------------
const SPR = {C: [540, 820], scale: 4.1, rev: 0.22, v: 0.42, r0: 0.29, dt: 0.045, h: 0.13};
function sprDrop(j, t, t0) {   // 번호 j 의 물방울 하나(잔디 밖으로 나가도 거르지 않음). 아직 나오지 않았으면 null
  const om = TAU * SPR.rev, tau = t0 + j * SPR.dt; if (tau > t) return null;
  const age = t - tau, ph = om * (tau - t0);
  const ex = Math.cos(ph), ez = Math.sin(ph), vx = SPR.v * ex - om * SPR.r0 * ez, vz = SPR.v * ez + om * SPR.r0 * ex;
  const x = SPR.r0 * ex + vx * age, z = SPR.r0 * ez + vz * age;
  return {j, tau, x, z, r: Math.hypot(x, z), x0: SPR.r0 * ex, z0: SPR.r0 * ez, vx, vz, age};
}
function sprDrops(t, t0) {
  const out = [];
  for (let j = 0; ; j++) { const d = sprDrop(j, t, t0); if (!d) break; if (d.r > 0.97) continue; out.push(d); }
  return out;
}
function sprinklerScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '비유', '도는 스프링클러를 위에서 보면'], [pl.p13 - 0.2, '켁 천문대의 설명', '점무늬 = 뿜었다 멈추기를 되풀이한 자국']]);
  const a12 = 1 - smooth((t - pl.p13Dots + 0.4) / 0.5);
  if (a12 > 0.01) {
    const S = W.sprinkler, t0 = pl.p12 - 3.0, om = TAU * SPR.rev;
    S.root.position.copy(W.V(SPR.C[0], SPR.C[1], 0)); S.root.scale.setScalar(SPR.scale);
    S.arm.rotation.set(0, om * (t - t0), 0);   // 팔의 방향 = 물방울이 나오는 방향(국소 x → (cos, −sin))
    const drops = sprDrops(t, t0);
    S.drops.forEach((m, i) => { const d = drops[drops.length - 1 - i]; m.visible = !!d; if (d) { m.position.set(d.x, SPR.h, -d.z); m.scale.setScalar(0.011); } });
    W.show('sprinkler'); W.aim(0, 58, SPR.C, 1.05); W.drawPx(stage, {rect: [0, 280, 1080, 1000], alpha: a12});
    const proj = pxProj(), toS = (x, z) => { const v = S.root.localToWorld(new THREE.Vector3(x, SPR.h, -z)); return proj(v.x, v.y, v.z); };
    // 물줄기(휘어 보임): 같은 때에 나온 순서대로 이은 선
    const aS = win(t, pl.p12Stream - 0.1, pl.p12Drop + 0.2) * a12;
    if (aS > 0.01) { const pts = drops.filter(d => d.age < 2.0).map(d => toS(d.x, d.z)).map(q => [q[0], q[1]]); dashed(c, pts, PAL.coolHi, 4, aS, [12, 8]); K.tagBox(stage, '물줄기는 휘어 보여도', 540, 1150, {alpha: aS * fadeA(t, pl.p12Curve - 0.2), color: PAL.cool}); }
    // 물방울 하나(곧게): 하나를 골라 그 길(나온 자리 → 지금 → 앞으로)
    const aD = win(t, pl.p12Drop - 0.45, pl.p12End + 0.6) * a12;   // 소리 p_drop(물방울) 순간에 다 켜져 있게(물방울은 0.15초 전에 노즐에서 나옴)
    if (aD > 0.01) {
      // 번호를 한 번 정한 물방울 하나만 따라간다(프레임마다 다시 고르지 않음 — 고른 물방울이 잔디 밖으로 나가도 다른 물방울로 바꾸지 않는다).
      // '물방울'(소리 p_drop) 바로 앞에 나온 것: 소리 순간에 노즐 가까이 있고, 잔디 끝(r = RE)에 닿으면 그 자리에서 0.5초 동안 흐려진다.
      // 표시는 잔디 끝을 넘어가지 않는다 — 점선(나온 자리 → 지금)·앞 화살표·표시가 함께 흐려진다.
      const jPick = Math.round((pl.p12Drop - 0.15 - t0) / SPR.dt), d = sprDrop(jPick, t, t0);
      if (d) {
        const RE = 0.97, FADE = 0.5, vv = d.vx * d.vx + d.vz * d.vz, pv = d.x0 * d.vx + d.z0 * d.vz, p2 = d.x0 * d.x0 + d.z0 * d.z0;
        const ageE = (-pv + Math.sqrt(pv * pv + vv * (RE * RE - p2))) / vv, ag = Math.min(d.age, ageE);   // 잔디 끝에 닿는 나이
        const aT = aD * (1 - smooth((d.age - ageE) / FADE));
        if (aT > 0.01) {
          const a = toS(d.x0, d.z0), b = toS(d.x0 + d.vx * ag, d.z0 + d.vz * ag), e = toS(d.x0 + d.vx * (ag + 1.1), d.z0 + d.vz * (ag + 1.1));
          withAlpha(c, aT, () => { line(c, [[a[0], a[1]], [b[0], b[1]]], PAL.warmHi, 3, {dash: [10, 8]}); arrow(c, [b[0], b[1]], [lerp(b[0], e[0], 0.5), lerp(b[1], e[1], 0.5)], rgba(PAL.warmHi, 0.75), 3, {dash: [10, 8]}); });
          K.tracer(c, b[0], b[1], 14, aT);
        }
      }
      K.tagBox(stage, '물방울 하나하나는 곧게', 540, 1150, {alpha: aD * fadeA(t, pl.p12Straight - 0.3), color: PAL.warm});
    }
    K.tagBox(stage, '비유', 900, 470, {alpha: a12, size: 26});
  }
  // s13: 정면 2단이 뿜었다 멈췄다 — 뿜음의 봉우리 = 소리
  const a13 = fadeA(t, pl.p13Dots - 0.4, 0.5);
  if (a13 > 0.01) {
    const om = TAU * PUFF.rev_per_s, thAt = tt => om * (tt - pl.p13Dots) + 0.6;   // 2단의 각도(설명 모형)
    W.show('tumble'); placeTumbler(FACE.C, thAt(t), FACE.sc); W.aim(6, 4, FACE.C, 1); W.drawPx(stage, {rect: [0, 280, 1080, 1000], alpha: a13});
    const proj = pxProj(), pts = [], R = rng(13);
    // 약하게 이어지는 배출(나선의 모양) + 뿜을 때의 진한 무더기(점무늬)
    for (let tau = pl.p13Dots - 0.2; tau < t; tau += 0.012) {
      const age = t - tau, th = thAt(tau), r = NOZ * FACE.sc + 82 * age, x = FACE.C[0] + Math.cos(th) * r, y = FACE.C[1] - Math.sin(th) * r;
      const [sx, sy] = proj(...W.V(x, y, 0).toArray()); pts.push({x: sx, y: sy, b: 0.35, s: 2.2 + 0.4 * age});
    }
    pl.puffs.forEach((tk, k) => {
      for (let i = 0; i < 120; i++) {
        const tau = tk + R.g() * PUFF.width_s, age = t - tau; if (age < 0) continue;
        const th = thAt(tau) + R.g() * 0.04, r = NOZ * FACE.sc + 82 * age * (1 + 0.07 * R.g());
        const x = FACE.C[0] + Math.cos(th) * r + R.g() * 3 * Math.sqrt(age), y = FACE.C[1] - Math.sin(th) * r + R.g() * 3 * Math.sqrt(age);
        const [sx, sy] = proj(...W.V(x, y, 0).toArray()); pts.push({x: sx, y: sy, b: 2.4, s: 1.8 + 0.4 * age});
      }
    });
    splatFace(stage, pts, a13);
    // 계기: 뿜음 등(켜짐 = 뿜는 중)
    let on = 0; for (const tk of pl.puffs) on = Math.max(on, Math.exp(-(((t - tk) / (PUFF.width_s * 1.6)) ** 2)));
    withAlpha(c, a13, () => {
      const x = 900, y = 520; rect(c, x - 110, y - 46, 220, 92, 14, rgba('#141416', 0.86), rgba(PAL.border, 0.95), 2);
      circle(c, x - 62, y, 18, on > 0.3 ? PAL.coolHi : '#2A2C30'); ring(c, x - 62, y, 18, PAL.grey, 2);
      stage.text(on > 0.3 ? '뿜음' : '멈춤', x + 20, y + 10, {size: 30, weight: 700, color: on > 0.3 ? PAL.coolHi : PAL.muted, align: 'center'});
    });
    K.tagBox(stage, '점무늬', 540, 1150, {alpha: a13 * fadeA(t, pl.p13Repeat), color: PAL.cool, size: 30});
    bottomNote(stage, '2단을 따라가며 본 설명 모형 · 뿜는 간격은 그림', a13);
  }
}

// ---------------------------------------------------------------------------------------------------
// sky — 땅 시점: 나선은 약 240 km 높이에서 초속 약 8 km 로(실제 빠르기로 가로지름) / 알갱이도 같은 빠르기 → 통째로 가로지르며 커짐
// ---------------------------------------------------------------------------------------------------
const PATH_KM = Math.hypot(W.G.x0_km - W.G.x1_km, W.G.z0_km - W.G.z1_km);
const Q_PER_S = 8 / PATH_KM;                    // 초속 8 km 를 길 비율로
const SKYQ = {q0: 0.5, tp0: 6.0};
function skyScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, dt = t - ctx.scene.start, q = SKYQ.q0 + Q_PER_S * dt, tp = SKYQ.tp0 + dt * 0.9;
  // 잔상: 지나온 자리(2단의 점) — s15 '땅에서'부터
  const at = groundView(stage, tp, q);
  K.headList(stage, t, [[0, '땅에서 올려다보면', '나선은 멈춰 있지 않다'], [pl.y15 - 0.2, '알갱이도 2단의 빠르기를 이어받아', '나선이 통째로 하늘을 가로지름']]);
  const aG = fadeA(t, pl.y15Ground - 0.2);
  if (aG > 0.01) { const pts = []; for (let s = 0; s <= dt; s += 0.25) { const g = groundAt(SKYQ.q0 + Q_PER_S * s); pts.push([g[0], g[1]]); }
    withAlpha(c, aG, () => { pts.forEach(([x, y], i) => { if (i % 4 === 0) circle(c, x, y, 4, rgba(PAL.warmHi, 0.6)); }); });
    K.note(stage, '지나온 자리', pts[0][0] + 10, pts[0][1] + 44, {alpha: aG, color: PAL.warmHi}); }
  // 이름표: 고도·속도(방향 화살표 = 진행 방향)
  const fwd = groundAt(q + 0.08), ang = Math.atan2(fwd[1] - at[1], fwd[0] - at[0]);
  const aA = win(t, pl.y14Alt - 0.1, ctx.scene.end - 0.2), aV = win(t, pl.y14Speed - 0.1, ctx.scene.end - 0.2);
  K.tagBox(stage, '고도 약 240 km', 270, 490, {alpha: aA, color: PAL.cool});
  K.tagBox(stage, '초속 약 8 km', 810, 490, {alpha: aV, color: PAL.warm});
  if (aV > 0.01) withAlpha(c, aV, () => arrow(c, [at[0] + Math.cos(ang) * 40, at[1] + Math.sin(ang) * 40], [at[0] + Math.cos(ang) * 150, at[1] + Math.sin(ang) * 150], PAL.warm, 5));
  K.tagBox(stage, '알갱이도 같은 빠르기', 810, 560, {alpha: win(t, pl.y15Same, pl.y15Grow + 0.6), size: 28});
  bottomNote(stage, '설명 모형 · 가로지르는 빠르기는 실제, 지나간 방향·나선 크기는 확인한 자료 없음', win(t, ctx.scene.start + 0.3, ctx.scene.end - 0.2));
}

// ---------------------------------------------------------------------------------------------------
// shadow — 지구 그림자 단면도(높이 약 6배 과장, 2026-12-18 사용자): 땅은 그림자 속, 높은 곳은 지평선 너머 햇빛 속
// ---------------------------------------------------------------------------------------------------
const SH = W.S, SG = W.shadow.geometry;
const SSP = {tp0: 2.2, rate: 0.36, k: 12, squash: 0.74, roll: -8 * D2R, box: [440, 380], phi0: 12, phi1: 27};   // 상자가 나선보다 커야 가장자리가 잘리지 않는다
const SHB = new Splat(SSP.box[0], SSP.box[1], createCanvas);
function shadowSpiral(tp) {
  SHB.clear(); const [BW, BH] = SSP.box;
  for (const pt of GL.list) {
    const q = localPos(pt, tp); if (!q) { if (pt.tau > tp) break; continue; }
    const x = q.l[0] * SSP.k, y = -q.l[1] * SSP.k * SSP.squash;
    SHB.add(BW / 2 + x * Math.cos(SSP.roll) - y * Math.sin(SSP.roll), BH / 2 + x * Math.sin(SSP.roll) + y * Math.cos(SSP.roll), Math.max(0.8, q.size * SSP.k * 0.5), q.b * 0.9);
  }
  SHB.add(BW / 2, BH / 2, 1.6, 6);
  return SHB.toLayer();
}
function shadowScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, sx = W.shadow.sx, sy = W.shadow.sy, cl = (x, a, b) => clamp((x - a) / (b - a)), T0 = ctx.scene.start;
  const sweep = smooth(cl(t, T0 + 0.2, T0 + 2.0)), tan = smooth(cl(t, pl.d17Horizon - 0.6, pl.d17Horizon + 0.4));
  c.fillStyle = `rgba(255,214,150,${0.12 * sweep})`; c.fillRect(0, 0, 1080, sy(1)); c.fillRect(0, sy(1), sx(0), 1920 - sy(1));
  c.fillStyle = `rgba(4,8,18,${0.55 * fadeA(t, pl.d16Dark - 0.3, 0.6)})`; c.fillRect(sx(0), sy(1), 1080 - sx(0), 1920 - sy(1));
  W.shadow.set(sweep, tan, fadeA(t, T0 + 0.6, 0.6));
  W.drawShadow(stage);
  const o = [sx(SG.obs[0]), sy(SG.obs[1])];
  // 나선: 2단의 궤도를 따라 이동(지나간 방향은 모형), 처음부터 보인다 — 무엇에 비쳐 빛났을까
  const phi = lerp(SSP.phi0, SSP.phi1, cl(t, T0, ctx.scene.end)) * D2R, ra = 1 + SG.alt, cc = [sx(ra * Math.sin(phi)), sy(ra * Math.cos(phi))];
  const bright = 0.75 + 0.35 * fadeA(t, pl.d18Bright - 0.2, 0.5);
  const L = shadowSpiral(SSP.tp0 + SSP.rate * (t - T0)); c.save(); c.globalCompositeOperation = 'lighter';
  lit(stage, k => { k.save(); k.globalAlpha = fadeA(t, T0 + 0.3, 0.5) * bright; k.drawImage(L, cc[0] - SSP.box[0] / 2, cc[1] - SSP.box[1] / 2); k.restore(); }, {gain: 0.6}); c.restore();
  // 관측자(하와이) + 위로 올라가는 높이 표시(그림자 속은 어둡고, 햇빛이 닿는 선을 넘으면 난색)
  const aO = fadeA(t, pl.d16Dark - 0.2);
  withAlpha(c, aO, () => circle(c, o[0], o[1], 10, PAL.ink));
  K.note(stage, '하와이 · 해 뜨기 한 시간쯤 전', o[0] - 250, o[1] + 64, {alpha: aO, color: PAL.ink, size: 28});
  K.note(stage, '땅은 아직 그림자 속', o[0] - 250, o[1] + 104, {alpha: aO * fadeA(t, pl.d17Shadow - 0.2), color: PAL.night, size: 28});
  // 높이 표시: '높이'부터 곧게 올라가 '먼저 닿습니다'(소리 d_line)에 정확히 햇빛이 닿는 선을 넘고, 0.8초 동안 조금 더 오른다
  const hA = pl.d17High - 0.1, up = [Math.sin(SG.depX), Math.cos(SG.depX)], hMax = 1 / Math.cos(SG.depX) - 1;
  const top = hMax * clamp((t - hA) / (pl.d17First - hA)) + 0.6 * hMax * prog(t, pl.d17First, pl.d17First + 0.8), hq = top;
  if (hq > 0.001) {
    const cross = hMax;
    const P0 = [sx(up[0]), sy(up[1])], Pc = [sx(up[0] * (1 + Math.min(top, cross))), sy(up[1] * (1 + Math.min(top, cross)))], Pt = [sx(up[0] * (1 + top)), sy(up[1] * (1 + top))];
    line(c, [P0, Pc], PAL.night, 5);
    if (top > cross) lit(stage, k => line(k, [Pc, Pt], PAL.warmHi, 5), {gain: 0.4});
    if (top > cross) K.note(stage, '여기부터 햇빛', Pt[0] - 150, Pt[1] + 8, {alpha: win(t, pl.d17First - 0.1, pl.d18Alt - 0.3), color: PAL.warmHi, size: 28});
  }
  K.note(stage, '햇빛 →', 110, sy(1) - 330, {alpha: fadeA(t, T0 + 0.6, 0.6), color: PAL.sun, size: 34});
  K.note(stage, '햇빛이 닿는 마지막 선', 200, sy(1) - 22, {alpha: fadeA(t, pl.d17Horizon), color: PAL.sun, size: 28});
  K.note(stage, '지구 그림자', sx(0.30), sy(1) + 62, {alpha: fadeA(t, pl.d17Shadow), color: PAL.night, size: 28});
  // s18: 관측자 → 나선 시선(점선) + 고도
  dashed(c, [o, cc], 'rgba(232,238,248,0.8)', 3, fadeA(t, pl.d18Dark - 0.2), [10, 8]);
  K.tagBox(stage, '나선 · 고도 약 240 km · 햇빛 속', 540, sy(1) - 160, {alpha: fadeA(t, pl.d18Alt - 0.1), color: PAL.cool, size: 30});
  bottomNote(stage, '높이 약 6배·나선 크기 과장 · 실제 240 km 는 지구 반지름의 4%', fadeA(t, T0 + 0.6));
  K.headList(stage, t, [[0, '해 뜨기 한 시간쯤 전', '땅은 캄캄한데 무슨 빛을?'], [pl.d17 - 0.2, '새벽에만 보이는 까닭', '땅은 그림자 속, 높은 곳은 햇빛 속'], [pl.d18 - 0.2, '고도 약 240 km 의 알갱이', '이미 햇빛 속']]);
}

// ---------------------------------------------------------------------------------------------------
// cases — s19 2022년 4월 · 2023년 1월에도 / s20 태평양 위에서 연료를 버리고 바다로(길은 그림) / s21 알갱이는 공기 속으로 떨어져 뜨거워지며 사라짐
// ---------------------------------------------------------------------------------------------------
const CASE_TRACKS = [   // 태평양 위 2단의 길(그림 — 실제 길 아님). 하와이 둘레를 지나 바다로 떨어지는 짧은 호.
  W.greatArc([-12, -150], [24, -162], 40, 1.03), W.greatArc([-8, -168], [30, -150], 40, 1.03), W.greatArc([-14, -140], [18, -152], 40, 1.03)];
const CASE_END = CASE_TRACKS.map(tr => tr[tr.length - 1]);
// s21 알갱이: 나선 모양(정면 모형을 납작하게 눕힌 것) 그대로 내려가 공기 띠에 닿으면 뜨거워져 사라진다(설명 그림)
const BURN = (() => { const R = rng(21), o = [], tp = 6;
  for (const pt of GL.list) { const q = localPos(pt, tp); if (!q || R.u() > 0.08) continue;
    o.push({x: 540 + q.l[0] * 52, y: 620 - q.l[1] * 52 * 0.38, v: 0.85 + 0.3 * R.u(), d: R.u(), b: q.b}); }
  return o; })();
function cases(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, E = W.earth;
  const a21 = fadeA(t, pl.c21 - 0.3, 0.5);
  if (a21 < 0.99) {
    E.setSunUTC(16.0); E.center(16, -156); W.aimGlobe(840, 0.8);
    for (let k = 0; k < 3; k++) E.setTrack(k + 1, CASE_TRACKS[k], clamp((t - pl.c20Pac + 0.2 - k * 0.35) / (pl.c20Sea + 0.12 * k - (pl.c20Pac - 0.2 + k * 0.35))), 0.85);   // 길 k 는 '바다로' + 0.12k 에 바다에 닿는다
    E.setTrack(0, TRACK_PTS, 0, 0);
    W.drawGlobe(stage, {alpha: 1 - a21});
    const hw = E.screen(20.3, -156.6);
    // 사례 카드: 2026년 12월(이 편) + 2022년 4월 + 2023년 1월 — 작은 나선
    const cards = [[pl.c19 - 0.1, '2026년 12월', 0.4], [pl.c19Y22, '2022년 4월', -0.9], [pl.c19Y23, '2023년 1월', 1.6]];
    cards.forEach(([t0, s, rot], k) => {
      const a = fadeA(t, t0) * (1 - smooth((t - pl.c20 + 0.3) / 0.4)) * (1 - a21), x = 200 + k * 340, y = 560;
      if (a <= 0.01) return;
      withAlpha(c, a * 0.55, () => line(c, [[x, y + 90], [hw[0], hw[1]]], PAL.line, 2, {dash: [6, 8]}));
      miniSpiral(stage, x, y, 170, 3.0 + 0.4 * k + (t - t0) * 0.5, a, rot, 0.75);
      K.tagBox(stage, s, x, y + 120, {alpha: a, size: 28, color: k === 0 ? PAL.warm : PAL.border});
    });
    K.tagBox(stage, '하와이', hw[0] + 70, hw[1] + 40, {alpha: 1 - a21, size: 26});
    // s20: 길 끝(바다)에 떨어진 자리 표시 + 여러 번
    const a20 = win(t, pl.c20Pac - 0.2, pl.c21 - 0.3);
    if (a20 > 0.01) {
      CASE_END.forEach(([la, lo], k) => { const s = E.screen(la, lo, 1.0); if (t >= pl.c20Sea + 0.12 * k) withAlpha(c, a20, () => { line(c, [[s[0] - 9, s[1] - 9], [s[0] + 9, s[1] + 9]], PAL.coolHi, 3); line(c, [[s[0] - 9, s[1] + 9], [s[0] + 9, s[1] - 9]], PAL.coolHi, 3); }); });
      K.tagBox(stage, '태평양 · 바다로 떨어짐', 540, 1080, {alpha: a20 * fadeA(t, pl.c20Sea), size: 28, color: PAL.cool});
      K.tagBox(stage, '하와이에서 여러 번 보임', 540, 1150, {alpha: a20 * fadeA(t, pl.c20Many - 0.1), size: 28});
      bottomNote(stage, '길은 그림(설명 모형) · 실제 길 아님', a20);
    }
  }
  if (a21 > 0.01) {
    // 지구 가장자리 위 알갱이들이 공기 속으로 내려가 뜨거워지며(난색 빛) 사라진다
    limbSet(); W.show('rocket'); W.second.set({visible: false, pos: W.V(0, 0, 0)}); W.limb.position.copy(W.V(540, 1100 + 4200, -300));
    W.aim(-6, 6, [540, 860], 1); W.limb.visible = true; W.drawLimb(stage, {alpha: a21});
    const LT = limbTable([540, 1100 + 4200, -300]), top = x => LT(x) - 30;       // 공기 띠(설명용, 실제 두께 아님)
    withAlpha(c, a21 * 0.6, () => { const pts = []; for (let x = 0; x <= 1080; x += 24) pts.push([x, top(x)]); line(c, pts, rgba(PAL.night, 0.5), 22); });
    K.note(stage, '공기', 160, top(160) - 22, {alpha: a21 * fadeA(t, pl.c21Air - 0.2), color: PAL.night, size: 28});
    const q = prog(t, pl.c21 + 0.2, pl.c21Gone + 0.6), ice = [], hot = [];
    for (const b of BURN) {
      const yt = top(b.x), f = (q * b.v * 1.3 - b.d * 0.25) * (yt - 600) / Math.max(60, yt - b.y);               // f: 공기 띠까지 내려온 정도(1 = 닿음), 넘친 만큼 뜨거워졌다 사라짐
      if (f < 1) ice.push({x: b.x, y: lerp(b.y, yt, clamp(f)), b: 1.6 * b.b, s: 2.2});
      else { const h = Math.exp(-(f - 1) * 8); if (h > 0.03) hot.push({x: b.x, y: yt + 6 * (f - 1), b: 9 * h, s: 3.4}); }
    }
    splatFace(stage, ice, a21);
    if (hot.length) splatFace(stage, hot, a21, [1.0, 0.62, 0.3], 1.1);
    // '우주의 소용돌이(은하)' — 지움
    const aX = win(t, pl.c21Space - 0.1, pl.c21Air, 0.3);
    if (aX > 0.01) { K.tagBox(stage, '우주의 소용돌이(은하)', 540, 560, {alpha: aX, size: 32}); withAlpha(c, aX * fadeA(t, pl.c21Not - 0.05, 0.15), () => line(c, [[350, 562], [730, 554]], PAL.warm, 5)); }
    K.tagBox(stage, '뜨거워지며 사라짐', 540, 1150, {alpha: a21 * fadeA(t, pl.c21Hot - 0.1), color: PAL.warm, size: 30});
  }
  K.headList(stage, t, [[0, '하와이 하늘에는', '2022년 4월과 2023년 1월에도'], [pl.c20 - 0.2, '이런 2단은', '태평양 위에서 연료를 버리고 바다로'], [pl.c21 - 0.2, '우주의 소용돌이가 아니다', '공기 속으로 떨어져 사라짐']]);
}

// ---------------------------------------------------------------------------------------------------
// close — 땅 시점의 나선 + 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), dt = t - ctx.scene.start;
  groundView(stage, 6.0 + dt * 0.9, 0.72 + Q_PER_S * dt);
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
  bottomNote(stage, '설명 모형', fadeA(t, pl.z22 + 0.4));
}

export const scenes = {hook, origin, stage: stageScene, essence, spin, sprinkler: sprinklerScene, sky: skyScene, shadow: shadowScene, cases, close};
