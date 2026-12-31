// 불멍 — 장면. 시각은 모두 plan.mjs 의 같은 시계에서 온다.
// 불: firesim/ 의 유체 계산과 경로추적으로 미리 만든 영상(foot.mjs). 사용자 "불을 매우 정교하게"(2026-12-31)에 따라 three.js 무대 규칙의 예외.
// 장작 속(pop)은 three.js(wood.mjs). 구름은 firesim/src/cloud.cpp.
// 빛나는 것: 불꽃·불씨·불똥(빛 지도 포함)뿐. 계기·글·물·공기 화살표는 무광.
// 단순화: 뇌파 줄기와 소리 반응 곡선은 모양만 그린 것(논문 초록의 경향), s12 의 선들은 '들쭉날쭉'의 그림, s20 의 점선은 가설의 방향,
//         실선은 r = .25 의 기울기. 수치가 있는 막대(혈압, 대화 비율)는 논문 값 그대로.
import fs from 'node:fs'; import path from 'node:path';
import * as K from './kit.mjs';
import {plan, simAt} from './plan.mjs';
import {foot, prepare as prep, layer, DIR} from './foot.mjs';
import {drawWood, pressure} from './wood.mjs';
import {clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, rgba, mix, arrow, poly} from '../../pipeline/render/index.mjs';
const {PAL} = K;
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.6}, bloom: {tight_alpha: 0.10, wide_alpha: 0.10}};   // 불이 화면을 덮는 편이라 번짐을 줄인다(불 영상에 이미 옅은 번짐이 있다)
export const events = [];
const P = ctx => plan(ctx.tl), fa = (t, a, d = 0.4) => smooth((t - a) / d), pr = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a)), ez = (t, a, b) => easeInOut(pr(t, a, b));
const TXT = {size: 28, weight: 700, color: PAL.ink};
const show = (stage, ctx, id, t, o = {}) => { const q = P(ctx).win.find(v => v.id === id); return foot(stage, q.clip, simAt(q, t) * 30, o); };
function shade(stage, y0, y1, k0, k1) { const c = stage.ctx, g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(8,8,10,${k0})`); g.addColorStop(1, `rgba(8,8,10,${k1})`); c.fillStyle = g; c.fillRect(0, y0, 1080, y1 - y0); }
const zoom = (k, cx, cy) => [cx - cx * k, cy - cy * k, 1080 * k, 1920 * k];
const capShade = (stage, k = 1) => { if (k > 0) { shade(stage, 1160, 1330, 0, 0.6 * k); shade(stage, 1330, 1650, 0.6 * k, 0); } };

function hook(stage, t, p, ctx) {
  const pl = P(ctx), h = pl.hook;
  if (t < h.cutIn) show(stage, ctx, 'hookA', t, {dst: zoom(1 + 0.05 * t, 540, 1250)});
  else if (t < h.cutOut) { const [x, y, w, hh] = zoom(1.0 + 0.012 * (t - h.cutIn), 540, 1000); show(stage, ctx, 'hookB', t, {dst: [x, y + 330, w, hh]}); shade(stage, 0, 330, 1, 1); shade(stage, 330, 800, 1, 0); }
  else show(stage, ctx, 'hookC', t, {dst: zoom(1.03 + 0.012 * (t - h.cutOut), 540, 1250)});
  capShade(stage);
  K.posterTitle(stage, ez(t, ...h.morph));
}

// 뇌파 ------------------------------------------------------------------------------------------------
const n1 = (x, s) => { const f = Math.floor(x), u = x - f, r = i => { const a = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return a - Math.floor(a); }; const w = u * u * (3 - 2 * u); return r(f) * (1 - w) + r(f + 1) * w - 0.5; };
function eeg(t, ch, alpha, tones, amp) {
  let v = 9 * n1(t * 7, ch) + 7 * n1(t * 17, ch + 9) + 4 * n1(t * 33, ch + 19) + alpha * 15 * Math.sin(t * 2 * Math.PI * 10 + ch) * (0.6 + 0.8 * (n1(t * 1.3, ch + 5) + 0.5));
  for (const q of tones) { const d = t - q - 0.2; if (d > -0.15 && d < 0.35) v -= amp * 34 * Math.exp(-d * d / 0.0022) - amp * 20 * Math.exp(-((d - 0.11) ** 2) / 0.004); }
  return v;
}
function brain(stage, t, p, ctx) {
  const pl = P(ctx), b = pl.brain, s3 = ctx.tl.sentence('s03'), s4 = ctx.tl.sentence('s04'), s5 = ctx.tl.sentence('s05'), c = stage.ctx;
  show(stage, ctx, 'brain', t, {dst: zoom(1.0 + 0.035 * p, 700, 1050)});
  { const c = stage.ctx, g = c.createLinearGradient(84, 0, 142, 0); g.addColorStop(0, 'rgba(6,6,9,1)'); g.addColorStop(1, 'rgba(6,6,9,0)'); c.fillStyle = g; c.fillRect(0, 0, 142, 1080); shade(stage, 1640, 1770, 0, 1); shade(stage, 1770, 1920, 1, 1); }   // 벽난로 입구 모서리와 앞턱은 어둠에 묻는다
  shade(stage, 0, 640, 0.75, 0); capShade(stage);
  K.head(stage, '일본 연구 · 2011'.replace(' · ', ', '), '불을 보는 동안의 뇌파', fa(t, ctx.scene.start + 0.2), fa(t, ctx.scene.start + 0.2));
  const X = 70, Y = 430, WW = 940, HH = 250, aP = fa(t, s3.start + 0.3);
  const amp = 1 - 0.62 * ez(t, ...b.shrink), al = ez(t, ...b.alpha), a1 = aP * (1 - fa(t, s4.start - 0.35, 0.35)), a2 = fa(t, s4.start, 0.35) * (1 - fa(t, s5.start - 0.35, 0.35)), a3 = fa(t, s5.start, 0.35);
  K.plate(stage, X, Y, WW, HH, aP);
  if (a1 > 0.01) withAlpha(c, a1, () => {   // 흘러가는 줄기 + 삐 소리 표시
    const span = 4.2, px = u => X + WW - 24 - (t - u) / span * (WW - 48);
    for (const q of b.tone) if (q < t && q > t - span) { const x = px(q); line(c, [[x, Y + 48], [x, Y + HH - 20]], rgba(PAL.cool, 0.55), 3); stage.text('삐', x, Y + 28, {size: 26, weight: 700, color: PAL.coolHi, align: 'center'}); }
    for (let ch = 0; ch < 2; ch++) { const pts = []; for (let i = 0; i <= 420; i++) { const u = t - span + i / 420 * span; if (u < s3.start - 0.5) continue; pts.push([px(u), Y + 100 + ch * 88 + eeg(u, ch * 3 + 1, 0.12, b.tone, 0.85)]); } if (pts.length > 1) line(c, pts, ch ? '#C9C3B8' : PAL.ink, 2.6); }
  });
  if (a2 > 0.01) withAlpha(c, a2, () => {   // 소리 하나에 대한 반응
    const f = (u, k) => { const g = (m, s, a) => a * Math.exp(-((u - m) ** 2) / (2 * s * s)); return -(g(0.10, 0.022, 26) + k * g(0.21, 0.032, 78) - g(0.155, 0.02, 20) - g(0.34, 0.05, 40)); };
    const px = u => X + 60 + u / 0.6 * (WW - 330), y0 = Y + 150, curve = k => Array.from({length: 121}, (_, i) => [px(i / 200), y0 + f(i / 200, k)]);
    line(c, [[px(0), y0], [px(0.6), y0]], 'rgba(255,255,255,0.18)', 2); line(c, [[px(0), Y + 40], [px(0), Y + HH - 28]], rgba(PAL.cool, 0.7), 3);
    stage.text('소리', px(0) + 12, Y + HH - 28, {size: 24, weight: 700, color: PAL.coolHi, align: 'left'});
    if (amp < 0.995) line(c, curve(1), 'rgba(241,237,230,0.30)', 3, {dash: [9, 8]});
    line(c, curve(amp), PAL.warmHi, 6);
    const x = X + WW - 170, H0 = 150; rect(c, x, Y + 188 - H0, 84, H0, 8, 'rgba(255,255,255,0.05)', 'rgba(241,237,230,0.35)', 2); rect(c, x, Y + 188 - H0 * amp, 84, H0 * amp, 8, PAL.warmHi); stage.text('반응 크기', x + 42, Y + 220, {size: 24, weight: 700, color: PAL.muted, align: 'center'});
  });
  if (a3 > 0.01) withAlpha(c, a3, () => {   // 알파파: 회를 거듭할수록
    const k = clamp(Math.floor(al * 3.999), 0, 3), span = 2.0, px = u => X + 330 + (u - t + span) / span * (WW - 360);
    const pts = []; for (let i = 0; i <= 420; i++) { const u = t - span + i / 420 * span, g = 0.35 + 1.5 * al; pts.push([px(u), Y + 128 + g * 26 * Math.sin(u * 2 * Math.PI * 9.6) * (0.65 + 0.9 * (n1(u * 1.7, 5) + 0.5)) + 5 * n1(u * 21, 2)]); } line(c, pts, PAL.warmHi, 4);
    for (let i = 0; i < 4; i++) { const v = (0.28 + 0.2 * i) * smooth((al * 4 - i) / 0.8), x = X + 40 + i * 66; rect(c, x, Y + 188 - 140 * v, 42, 140 * v, 5, i === k ? PAL.warmHi : '#8F6A4C'); }
    stage.text('회를 거듭할수록', X + 160, Y + 220, {size: 24, weight: 700, color: PAL.muted, align: 'center'});
    stage.text('알파파', X + WW - 30, Y + 34, {size: 28, weight: 700, color: PAL.ink, align: 'right'});
  });
}

function soft(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.soft, c = stage.ctx, n = (t - ctx.scene.start) * 30, L = layer('soft'), lc = L.getContext('2d');
  show(stage, ctx, 'soft', t, {src: [0, 150, 1080, 1770], dst: [0, 760, 1080, 1770]});
  const cs = {...stage, ctx: lc, gain: null}; foot(cs, 'cloud', n, {dst: [0, 0, 1080, 1240], gain: 0});
  lc.globalCompositeOperation = 'destination-in'; const g = lc.createLinearGradient(0, 760, 0, 1090); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); lc.fillStyle = g; lc.fillRect(0, 0, 1080, 1920);
  c.drawImage(L, 0, 0); shade(stage, 0, 470, 0.62, 0); capShade(stage);
  K.unlitRect(stage, 0, 0, 1080, 800, 1);
  const a = fa(t, q.name, 0.5); K.head(stage, a > 0 ? '심리학의 말' : '', '부드러운 매혹', a, a);
  const e = fa(t, q.end, 0.4), s0 = fa(t, ctx.scene.start + 0.3);
  K.tagBox(stage, '구름', 150, 560, {size: 32, alpha: s0, color: PAL.cool}); K.tagBox(stage, '불꽃', 150, 1130, {size: 32, alpha: Math.max(e, 0), color: PAL.warm});
}

// 폭 50cm 불 ------------------------------------------------------------------------------------------
let TR = null; const tracers = () => (TR ??= fs.existsSync(path.join(DIR, 'pool_tr.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'pool_tr.json'), 'utf8')) : {f: {}, puffs: []});
/** 영상 시각 → 60 fps 계산 프레임: 처음엔 2배 느리게, s09 부터 실제 빠르기 */
export const poolFrame = (t, ctx) => { const a = ctx.scene.start, f = P(ctx).flame.fast; const m = Math.min((f - a) * 30, 842 - (ctx.scene.end - f) * 60); return t < f ? (t - a) / (f - a) * m : m + (t - f) * 60; };   // 계산한 길이에 맞춰 느린 쪽을 아주 조금 줄인다
function flame(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.flame, c = stage.ctx, n = poolFrame(t, ctx), T = tracers();
  foot(stage, 'pool', n); shade(stage, 0, 390, 0.94, 0.86); shade(stage, 390, 620, 0.86, 0); capShade(stage);
  const slow = t < q.fast;
  K.head(stage, slow ? '2배 느리게' : '실제 빠르기', '불꽃이 일렁이는 까닭', fa(t, ctx.scene.start + 0.2) * (slow ? 1 - fa(t, q.fast - 0.3, 0.3) : fa(t, q.fast, 0.3)), fa(t, ctx.scene.start + 0.2));
  // 뜨거운 기체: 위로 솟는 화살표
  const up = fa(t, q.hot, 0.5) * (1 - fa(t, q.cold - 0.5, 0.5));
  if (up > 0.01) for (const [x, k] of [[-1, 0], [1, 0.4]]) { const u = ((t * 0.55 + k) % 1), xx = 540 + x * 205, y = 1120 - 330 * u, a = up * Math.sin(Math.PI * u); withAlpha(c, a, () => arrow(c, [xx, y + 150], [xx, y], PAL.warmHi, 9, {head: 30})); }
  K.tagBox(stage, '뜨거워서 가벼운 기체', 540, 470, {size: 32, alpha: up, color: PAL.warm});
  // 찬 공기: 계산한 속도장을 따라 흐르는 자취
  const ac = fa(t, q.cold - 0.2, 0.6) * (1 - 0.55 * fa(t, q.fast, 0.5)), tr = T.f[Math.round(clamp(n, 0, 843) / 2) * 2];
  if (tr && ac > 0.01) withAlpha(c, ac, () => { for (const [x, y, x1, y1, x2, y2, k] of tr) { c.beginPath(); c.moveTo(x2, y2); c.quadraticCurveTo(x1, y1, x, y); c.strokeStyle = rgba(PAL.cool, 0.20 + 0.5 * k); c.lineWidth = 3 + 2 * k; c.lineCap = 'round'; c.stroke(); circle(c, x, y, 3 + 2.6 * k, rgba(PAL.coolHi, 0.35 + 0.6 * k)); } });
  const la = fa(t, q.cold, 0.4) * (1 - fa(t, q.ring - 0.3, 0.3)); K.tagBox(stage, '찬 공기', 190, 1110, {size: 32, alpha: la, color: PAL.cool}); K.tagBox(stage, '찬 공기', 890, 1110, {size: 32, alpha: la, color: PAL.cool});
  const pu = T.puffs.filter(v => v.f <= n).at(-1), nx = T.puffs.find(v => v.f > n);   // 고리 하나를 따라 올라가다 흐려지고, 다음 고리에서 다시 나타난다
  const lr = fa(t, q.ring, 0.4) * (1 - fa(t, q.fast - 0.4, 0.3)) * (pu ? smooth((n - pu.f) / 5) : 0) * (nx ? smooth((nx.f - n) / 5) : 1);
  if (pu && lr > 0.01) { const yy = clamp(pu.y0 + 36 + (n - pu.f) * pu.dy, 470, 1180); K.tagBox(stage, '고리 소용돌이', 200, yy, {size: 30, alpha: lr, color: PAL.cool}); K.unlitRect(stage, 300, yy - 6, 70, 12, 0); withAlpha(c, lr, () => line(c, [[312, yy], [372, yy]], PAL.coolHi, 4)); }
  // 실제 빠르기: 부풀 때마다 센다
  const af = fa(t, q.fast + 0.2, 0.4);
  if (af > 0.01) {
    const sc = 1920 / (2 * Math.tan(18 * Math.PI / 180) * 6.33), w = 0.25 * sc; withAlpha(c, af, () => { line(c, [[540 - w, 1268], [540 + w, 1268]], PAL.ink, 4); line(c, [[540 - w, 1256], [540 - w, 1280]], PAL.ink, 4); line(c, [[540 + w, 1256], [540 + w, 1280]], PAL.ink, 4); });
    K.tagBox(stage, '50 cm', 540, 1230, {size: 26, alpha: af});
    const f0 = poolFrame(q.fast, ctx), sec = (n - f0) / 60, X = 90, WW = 900, Y = 492, D = Math.max(5, (ctx.scene.end - q.fast)); K.plate(stage, X - 30, Y - 62, WW + 60, 124, af, 0.85);
    withAlpha(c, af, () => {
      for (let i = 0; i <= Math.floor(D); i++) { const x = X + i / D * WW; line(c, [[x, Y + 12], [x, Y + 26]], PAL.muted, 3); stage.text(`${i}초`, x, Y + 44, {size: 22, weight: 700, color: PAL.muted, align: i ? 'center' : 'left'}); }
      line(c, [[X, Y + 12], [X + WW, Y + 12]], 'rgba(255,255,255,0.3)', 3);
      for (const v of T.puffs) { const s = (v.f - f0) / 60; if (s < 0.05 || s > sec) continue; const k = 1 + 0.9 * Math.exp(-(sec - s) * 7); circle(c, X + s / D * WW, Y - 18, 13 * k, PAL.warmHi); }
      line(c, [[X + clamp(sec / D) * WW, Y - 46], [X + clamp(sec / D) * WW, Y + 12]], PAL.warm, 4);
    });
    K.plate(stage, 540 - 215, 582, 430, 100, fa(t, q.count, 0.4), 0.88);
    K.bigNumber(stage, '1초에 두 번쯤', 540, 632, {size: 60, alpha: fa(t, q.count, 0.4)});
  }
}

function pop(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.pop, c = stage.ctx, z = ez(t, ...q.zoom), a = fa(t, q.zoom[1] - 0.45, 0.45), S = ctx.scene.start;
  if (t < pl.crack) {
    const k = lerp(1, 4.2, z ** 1.6), cx = 545, cy = 760;   // 장작 겉 → 속으로
    if (a < 1) { show(stage, ctx, 'popIn', t, {dst: [540 - cx * k, lerp(cy, 900, z) - cy * k, 1080 * k, 1920 * k]}); const r = lerp(120, 760, z); withAlpha(c, (1 - a) * fa(t, S + 0.2, 0.3), () => { c.beginPath(); c.arc(540, lerp(cy, 900, z), r, 0, 7); c.strokeStyle = PAL.ink; c.lineWidth = 5; c.stroke(); }); }
    drawWood(stage, t, q, a, [0, 240, 1080, 1330]);
    if (a > 0) withAlpha(c, a, () => { shade(stage, 240, 440, 1, 0); shade(stage, 1230, 1570, 0, 1); shade(stage, 0, 241, 1, 1); shade(stage, 1569, 1920, 1, 1); });
    const lab = fa(t, q.heat, 0.4); K.head(stage, '장작 속', '갇힌 물이 부풀면', a, lab);
    K.tagBox(stage, t < q.steam ? '물' : '수증기', 170, 520, {size: 32, alpha: lab * (t < q.steam ? 1 - fa(t, q.steam - 0.25, 0.2) : fa(t, q.steam, 0.25)) * (1 - fa(t, q.burst, 0.2)), color: PAL.cool});
    const pa = fa(t, q.steam - 0.2, 0.4) * (1 - fa(t, q.burst + 0.9, 0.3)); if (pa > 0.01) {   // 압력 계기
      const X = 948, Y = 1130, H = 520, v = pressure(t, q); K.plate(stage, X - 58, Y - H - 70, 150, H + 130, pa, 0.8);
      withAlpha(c, pa, () => { rect(c, X - 14, Y - H, 60, H, 8, 'rgba(255,255,255,0.10)'); rect(c, X - 14, Y - H * clamp(v), 60, H * clamp(v), 8, mix('#8F6A4C', PAL.warm, v)); line(c, [[X - 34, Y - H * 0.99], [X + 66, Y - H * 0.99]], PAL.ink, 5); stage.text('압력', X + 16, Y + 32, {size: 26, weight: 700, color: PAL.ink, align: 'center'}); stage.text('버티는 힘', X + 16, Y - H - 34, {size: 24, weight: 700, color: PAL.ink, align: 'center'}); });
    }
  } else { show(stage, ctx, 'popOut', t, {dst: zoom(1.04 + 0.01 * (t - pl.crack), 540, 900)}); }
}

// 혈압 ------------------------------------------------------------------------------------------------
const RS = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
function screen(stage, t, ctx, a, mute, on) {
  const c = stage.ctx, x = 90, y = 440, w = 900, h = 506;
  withAlpha(c, a, () => { rect(c, x - 14, y - 14, w + 28, h + 28, 16, '#1B1C20', '#3A3B40', 3); show(stage, ctx, 'test', t, {src: [0, 742, 1080, 607], dst: [x, y, w, h]}); });
  const ic = (s, al, col) => { if (al > 0.01) K.tagBox(stage, s, x + w - 108, y + 44, {size: 28, alpha: al * a, color: col}); };
  ic('소리 끔', mute, PAL.cool); ic('소리 켬', on, PAL.warm);
}
function test(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.test, c = stage.ctx, aS = fa(t, ctx.scene.start + 0.1), mute = fa(t, q.mute, 0.3) * (1 - fa(t, q.sound, 0.3)), on = fa(t, q.sound + 0.1, 0.3);
  K.head(stage, '미국 연구, 2014', '불을 보기 전과 본 뒤의 혈압', aS, aS); screen(stage, t, ctx, aS, mute, on);
  const aG = fa(t, q.cuff - 0.2, 0.5), X = 90, Y = 990, WW = 900, HH = 250; K.plate(stage, X, Y, WW, HH, aG);
  const xa = X + 210, xb = X + 480, yOf = v => Y + 118 - v * 6.2;
  withAlpha(c, aG, () => { stage.text('보기 전', xa, Y + HH - 26, {...TXT, align: 'center', size: 26}); stage.text('본 뒤', xb, Y + HH - 26, {...TXT, align: 'center', size: 26}); for (const x of [xa, xb]) line(c, [[x, Y + 22], [x, Y + HH - 52]], 'rgba(255,255,255,0.16)', 3); stage.text('수축기', X + 84, Y + 100, {size: 26, weight: 700, color: PAL.muted, align: 'center'}); stage.text('혈압', X + 84, Y + 134, {size: 26, weight: 700, color: PAL.muted, align: 'center'}); });
  if (aG > 0.5 && mute < 0.5 && on < 0.5) circle(c, xa, yOf(0), 11, PAL.ink);
  if (mute > 0.01) withAlpha(c, mute, () => { const k = ez(t, q.mute + 0.5, q.mute + 1.9); for (let i = 0; i < 9; i++) { const y0 = (RS(i) - 0.5) * 12, y1 = y0 + (RS(i + 20) - 0.5) * 19; line(c, [[xa, yOf(y0)], [lerp(xa, xb, k), yOf(lerp(y0, y1, k))]], rgba(PAL.cool, 0.8), 4); circle(c, xa, yOf(y0), 6, PAL.coolHi); if (k > 0.98) circle(c, xb, yOf(y1), 6, PAL.coolHi); } });
  K.bigNumber(stage, '들쭉날쭉', X + 720, Y + 112, {size: 48, alpha: mute * fa(t, q.mute + 1.5, 0.3), color: PAL.coolHi});
  if (on > 0.01) withAlpha(c, on, () => { const k = ez(t, q.drop, q.six + 0.5), y0 = 5, y1 = y0 - 5.9 * 2; line(c, [[xa, yOf(y0)], [xb, yOf(y0)]], 'rgba(255,255,255,0.28)', 3, {dash: [9, 9]}); if (k > 0) line(c, [[xa, yOf(y0)], [lerp(xa, xb, k), yOf(lerp(y0, y1, k))]], PAL.warmHi, 9); circle(c, xa, yOf(y0), 11, PAL.ink); if (k > 0.98) circle(c, xb, yOf(y1), 12, PAL.warmHi); });
  K.note(stage, '60명, 15분', X + 720, Y + 206, {size: 30, alpha: fa(t, q.n, 0.4), color: PAL.ink});
  K.bigNumber(stage, '−5.9', X + 676, Y + 92, {size: 80, alpha: fa(t, q.six, 0.3)}); K.note(stage, 'mmHg', X + 812, Y + 106, {size: 28, alpha: fa(t, q.six, 0.3)});
}

function again(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.again, c = stage.ctx, S = ctx.scene.start;
  show(stage, ctx, 'again', t, {alpha: 0.42, gain: 0.3, dst: zoom(1.12, 540, 1250)}); shade(stage, 0, 1920, 0.35, 0.35); capShade(stage);
  const a1 = fa(t, S + 0.2) * (1 - fa(t, q.b98 - 0.4, 0.35)), a2 = fa(t, q.b98, 0.4), X = 80, Y = 450, WW = 920, HH = 760, B = Y + HH - 110;
  K.plate(stage, X, Y, WW, HH, Math.max(fa(t, S + 0.2), a2), 0.80);
  K.head(stage, '한계', '시작할 때 이미 높았다', a1, a1); K.head(stage, '다음 연구, 98명', '소리만, 불만, 둘 다', a2, a2);
  if (a1 > 0.01) withAlpha(c, a1, () => {   // 축은 눈금 없이: 논문은 시작 차이가 유의하다는 것만 옮긴다
    const k = ez(t, q.base, q.base + 1.1), dn = ez(t, q.base + 1.2, q.base + 2.6), x1 = X + 300, x2 = X + 640, h1 = 330, h2 = 330 + 130 * k;
    rect(c, x1 - 75, B - h1, 150, h1, 10, '#77736C'); rect(c, x2 - 75, B - h2, 150, h2, 10, 'rgba(245,160,102,0.28)', PAL.warmHi, 3); rect(c, x2 - 75, B - h2 + 118 * dn, 150, h2 - 118 * dn, 10, PAL.warmHi);
    stage.text('견준 쪽', x1, B + 44, {...TXT, size: 30, align: 'center'}); stage.text('불과 소리', x2, B + 44, {...TXT, size: 30, align: 'center'});
    line(c, [[X + 120, B - h1], [x2 + 75, B - h1]], 'rgba(255,255,255,0.35)', 3, {dash: [10, 9]}); line(c, [[X + 90, B], [X + WW - 90, B]], 'rgba(255,255,255,0.4)', 3);
    withAlpha(c, k, () => stage.text('시작 혈압', x2 + 92, B - h2 + 8, {size: 26, weight: 700, color: PAL.warmHi, align: 'left'}));
    withAlpha(c, dn, () => stage.text('끝난 뒤', x2 + 92, B - h2 + 126, {size: 26, weight: 700, color: PAL.ink, align: 'left'}));
    withAlpha(c, fa(t, q.doubt + 0.3), () => stage.text('끝난 뒤 값은 뚜렷이 다르지 않다', X + WW / 2, Y + 74, {size: 34, weight: 700, color: PAL.ink, align: 'center'}));
  });
  if (a2 > 0.01) withAlpha(c, a2, () => {   // Clark 외 표: 앞 → 뒤, p
    const D = [['소리만', 123.30, 120.53, '.001', q.only], ['불만', 123.42, 121.13, '.01', q.both - 0.2], ['둘 다', 121.82, 120.20, '.08', q.both + 1.4]], y = v => B - (v - 119.5) / 4.6 * 470;
    for (const v of [120, 122, 124]) { line(c, [[X + 100, y(v)], [X + WW - 40, y(v)]], 'rgba(255,255,255,0.13)', 2); stage.text(String(v), X + 86, y(v), {size: 24, weight: 500, color: PAL.muted, align: 'right'}); }
    stage.text('수축기 혈압(mmHg), 보기 전과 본 뒤', X + 40, Y + 54, {size: 26, weight: 700, color: PAL.muted, align: 'left'});
    D.forEach(([s, v0, v1, pv, t0], i) => {
      const x = X + 225 + i * 260, a = fa(t, t0 - 0.1), k = ez(t, t0 + 0.2, t0 + 1.2), col = i < 2 ? PAL.warmHi : PAL.bar;
      withAlpha(c, a, () => { line(c, [[x - 62, y(v0)], [lerp(x - 62, x + 62, k), y(lerp(v0, v1, k))]], col, 9); circle(c, x - 62, y(v0), 12, PAL.ink); if (k > 0.98) circle(c, x + 62, y(v1), 13, col); stage.text(s, x, B + 40, {...TXT, size: 32, align: 'center'}); withAlpha(c, k, () => { stage.text(`−${(v0 - v1).toFixed(1)}`, x, y(v0) - 52, {role: 'display', size: 44, weight: 700, color: col, align: 'center'}); stage.text(`p = ${pv}`, x, B + 78, {size: 24, weight: 500, color: PAL.muted, align: 'center'}); }); });
    });
  });
  K.tagBox(stage, '심사 전 논문', 880, 412 + 92, {size: 28, alpha: fa(t, q.draft, 0.3), color: PAL.cool});
}

function night(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.night, c = stage.ctx, S = ctx.scene.start;
  show(stage, ctx, 'night', t, {dst: zoom(1.0 + 0.05 * p, 540, 1120)}); shade(stage, 0, 420, 0.5, 0); capShade(stage);
  const a0 = fa(t, S + 0.2) * (1 - fa(t, q.who - 0.4, 0.3)), a1 = fa(t, q.who, 0.4) * (1 - fa(t, q.guess - 0.4, 0.3)), a2 = fa(t, q.guess, 0.4);
  K.head(stage, '', '왜 하필 불일까?', 0, a0); K.head(stage, '주호안시 사람들, 1974년', '낮의 말, 밤의 말', a1, a1); K.head(stage, '가설', '불 곁의 밤이 남긴 성향', a2, a2);
  const X = 90, WW = 900, Y = 440, HH = 214, ad = fa(t, q.day - 0.2) * a1, an = fa(t, q.night) * a1;
  K.plate(stage, X, Y, WW, HH, ad, 0.62);
  const row = (y, name, segs, a, t0) => withAlpha(c, a, () => { stage.text(name, X + 34, y, {...TXT, size: 32, align: 'left'}); let x = X + 120; const L = WW - 160; rect(c, x, y - 32, L, 64, 8, 'rgba(255,255,255,0.08)'); for (const [v, s, col, ink, dt] of segs) { const k = easeOut(pr(t, t0 + dt, t0 + dt + 0.8)), w = L * v * k; if (w > 2) rect(c, x, y - 32, w - 4, 64, 8, col); withAlpha(c, smooth((k - 0.6) / 0.4), () => stage.text(s, x + L * v / 2, y, {size: 28, weight: 700, color: ink, align: 'center'})); x += L * v; } });
  row(Y + 60, '낮', [[0.31, '생계 31%', '#4F7FAE', '#FFFFFF', 0.4], [0.34, '불평 34%', '#8A9099', '#14141A', 1.4]], ad, q.day);
  row(Y + 152, '밤', [[0.81, '이야기 81%', PAL.warmHi, '#1A120C', Math.max(0.3, q.story - q.night - 0.2)]], an, q.night);
}

function child(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.child, c = stage.ctx, S = ctx.scene.start;
  show(stage, ctx, 'child', t, {alpha: 0.42, gain: 0.3, dst: zoom(1.12, 540, 1250)}); shade(stage, 0, 1920, 0.35, 0.35); capShade(stage);
  const a = fa(t, S + 0.2), X = 80, Y = 450, WW = 920, HH = 760, x0 = X + 130, x1 = X + WW - 70, y0 = Y + HH - 120, y1 = Y + 90;
  K.head(stage, t < q.data ? '가설' : '설문, 231명', '어릴 때 불을 접한 만큼', a, a); K.plate(stage, X, Y, WW, HH, a, 0.80);
  withAlpha(c, a, () => {
    arrow(c, [x0, y0], [x1 + 24, y0], PAL.muted, 4, {head: 18}); arrow(c, [x0, y0], [x0, y1 - 24], PAL.muted, 4, {head: 18});
    stage.text('어릴 때 불을 접한 정도', (x0 + x1) / 2, y0 + 52, {...TXT, size: 30, align: 'center'}); c.save(); c.translate(x0 - 56, (y0 + y1) / 2); c.rotate(-Math.PI / 2); stage.text('불을 좋아하는 정도', 0, 0, {...TXT, size: 30, align: 'center'}); c.restore();
  });
  const L = (k, f, col, w, dash) => { if (k <= 0) return; const xe = lerp(x0 + 40, x1 - 20, k); line(c, [[x0 + 40, f(0)], [xe, f(k)]], col, w, dash ? {dash} : {}); };
  const mid = (y0 + y1) / 2, k1 = ez(t, q.hyp + 0.8, q.hyp + 2.6), k2 = ez(t, q.rise, q.rise + 1.8), f1 = u => mid - 150 + 300 * u, f2 = u => mid + 105 - 210 * u;
  withAlpha(c, a * (1 - 0.45 * fa(t, q.data)), () => { L(k1, f1, PAL.coolHi, 7, [18, 14]); if (k1 > 0.9) stage.text('가설', x1 - 40, f1(1) + 44, {...TXT, size: 32, color: PAL.coolHi, align: 'center'}); });
  withAlpha(c, a, () => { L(k2, f2, PAL.warmHi, 11); if (k2 > 0.95) stage.text('설문 결과', x1 - 70, f2(1) - 46, {...TXT, size: 34, color: PAL.warmHi, align: 'center'}); });
}

function close(stage, t, p, ctx) {
  const pl = P(ctx), q = pl.close; show(stage, ctx, 'close', t, {dst: zoom(1.10 - 0.08 * p, 540, 960)}); shade(stage, 0, 620, 0.55, 0); capShade(stage);
  K.closing(stage, fa(t, q.text, 0.5), fa(t, q.last + 0.6, 0.5), fa(t, q.last + 0.9, 0.5));
}
/** 맺음말과 그 뒤: 자막 말고는 글이 없다. 불꽃으로 아주 천천히 다가가고, 마지막 말이 끝나면 자막 뒤의 어두운 띠도 걷는다 */
function ending(stage, t, p, ctx) { const u = t - ctx.scene.start, k = 1.12 + 0.014 * u; show(stage, ctx, 'ending', t, {dst: zoom(k, 540, 1080)}); capShade(stage, 1 - ez(t, P(ctx).ending.last + 0.3, P(ctx).ending.last + 2.0)); }
/** 그 시각에 쓰는 불·구름 그림을 미리 읽는다(render.mjs 가 프레임마다 부른다) */
export async function prepare(tl, t) {
  const pl = plan(tl), sc = tl.sceneAt(t), need = pl.win.filter(q => t >= q.a - 1e-6 && t <= q.b + 1e-6).map(q => [q.clip, simAt(q, t) * 30]);
  if (sc.id === 'soft') need.push(['cloud', (t - sc.start) * 30]); if (sc.id === 'flame') need.push(['pool', poolFrame(t, {tl, scene: sc})]);
  await prep(need);
}
export const scenes = {hook, brain, soft, flame, pop, test, again, night, child, close, ending};
