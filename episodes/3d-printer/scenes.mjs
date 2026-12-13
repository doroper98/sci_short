// 59 3D 프린터 — 장면. 시각은 모두 plan.mjs(같은 시계), 크기·층·경로·시간은 model.mjs(한 자, mm)에서 온다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 톱니바퀴가 줄을 밀고 → 달궈진 노즐에서 녹아 → 가는 선으로 나와 →
// 아래층에 붙고 → 한 층이 끝나면 노즐이 0.2 mm 올라가 → 층이 쌓여 물건이 된다. 층 계기·층 틱 소리는 같은 layersAt 값.
// 빛나는 것(lit)은 열과 빛 에너지뿐: 달궈진 노즐 끝, 막 나온 녹은 선(식으며 꺼짐), 자외선 점·레이저 점. 플라스틱 물건·프린터는 무광.
// 색: 난색 = 열(노즐·녹은 선·온도), 한색 = 식어 굳은 플라스틱·설계한 경로.
// 시간 배율: hook 빨리 감기(실제 약 20분 → 2초), 층 쌓기는 장면마다 실제보다 빠르게(쪽지), 붙는 순간 확대는 크기 과장(쪽지).
import * as K from './kit.mjs';
import * as M from './model.mjs';
import {plan, at, FF, TIME} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, rgba, mix, ring, arrow, poly} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.5}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const lin = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
const NOTE_Y = 470;
const fmtMin = m => m >= 60 ? `약 ${Math.floor(m / 60)}시간 ${Math.round((m % 60) / 10) * 10}분` : `약 ${Math.round(m)}분`;
const LAYERS = {};
const layersOf = (h, sc = 1) => (LAYERS[h + ':' + sc] ||= M.layers(h, sc));
const SUPS = {};
const supportsOf = h => (SUPS[h] ||= M.supports(layersOf(h), h));

// ---------------------------------------------------------------------------------------------------
// 물건(앞에서 본 모습): 층마다 판 하나 — 원기둥 명암(무광). n = 쌓인 층(실수 — 소수 부분은 지금 긋는 층).
// o: {cx, bed, s(px/mm), h(층 mm), n, sup(받침), supAlpha, supDrop, alpha, hot(지금 층의 녹은 선을 빛으로)}
// 돌려주는 것: 노즐 끝 자리 [x, y] (지금 층 위, 선을 긋는 자리)
// ---------------------------------------------------------------------------------------------------
function slabFill(c, cx, r, s, lo = PAL.plasticLo, mid = PAL.plastic, hi = PAL.plasticHi) {
  const g = c.createLinearGradient(cx - r * s, 0, cx + r * s, 0);
  g.addColorStop(0, lo); g.addColorStop(0.28, hi); g.addColorStop(0.62, mid); g.addColorStop(1, mix(lo, '#000000', 0.25));
  return g;
}
function pawn(stage, o) {
  const c = stage.ctx, s = o.s, h = o.h ?? M.LAYER, L = layersOf(h), n = clamp(o.n, 0, L.length), cx = o.cx, bed = o.bed;
  const full = Math.floor(n), f = n - full, a = o.alpha ?? 1;
  if (a <= 0.01) return null;
  c.save(); c.globalAlpha *= a;
  const S = o.sup ? supportsOf(h) : null;
  const lineA = s * h >= 4.5 ? 0.22 : 0;
  for (let j = 0; j < Math.min(L.length, full + 1); j++) {
    const l = L[j], y0 = bed - l.z1 * s, hh = l.z1 * s - l.z0 * s + 0.6;
    const frac = j < full ? 1 : f;
    if (frac <= 0) continue;
    if (S && S[j]) {          // 받침: 물체 바깥의 고리(빗금 무늬), 떼어 내면 아래로 떨어지며 사라짐
      const sp = S[j], sa = o.supAlpha ?? 1, dy = (o.supDrop ?? 0);
      if (sa > 0.01) withAlpha(c, sa, () => {
        for (const sg of [-1, 1]) {
          const xa = cx + sg * sp.rin * s, xb = cx + sg * sp.rout * s;
          rect(c, Math.min(xa, xb), y0 + dy, Math.abs(xb - xa) * (j < full ? 1 : frac), hh, 0, rgba(PAL.support, 0.9));
          if ((l.k % 2) === 0) line(c, [[Math.min(xa, xb), y0 + dy + hh / 2], [Math.max(xa, xb), y0 + dy + hh / 2]], rgba('#2A2F35', 0.55), 1);
        }
      });
    }
    const x0 = cx - l.r * s, w = 2 * l.r * s * frac;
    c.fillStyle = slabFill(c, cx, l.r, s); c.fillRect(x0, y0, w, hh);
    if (lineA > 0) line(c, [[x0, y0 + 0.5], [x0 + w, y0 + 0.5]], rgba('#000000', lineA), 1);
  }
  c.restore();
  // 지금 긋는 층: 노즐 끝은 선이 그어진 끝(왼 → 오)
  const cur = L[Math.min(L.length - 1, full)];
  if (!cur) return null;
  const tipY = bed - (full < L.length ? cur.z1 : L[L.length - 1].z1) * s;
  const tipX = full < L.length ? cx - cur.r * s + 2 * cur.r * s * f : cx;
  if (o.hot && full < L.length && f > 0.01) {          // 막 나온 녹은 선(빛) — 노즐 바로 뒤 일부만, 식으며 꺼짐
    const tail = Math.min(2 * cur.r * s * f, 2 * cur.r * s * 0.35), y0 = tipY, hh = Math.max(2, h * s);
    lit(stage, cx2 => {
      const g = cx2.createLinearGradient(tipX - tail, 0, tipX, 0);
      g.addColorStop(0, rgba(PAL.hot, 0)); g.addColorStop(1, rgba(PAL.hot, 0.95 * a));
      cx2.fillStyle = g; cx2.fillRect(tipX - tail, y0, tail, hh);
      const g2 = cx2.createLinearGradient(tipX - tail * 0.4, 0, tipX, 0);
      g2.addColorStop(0, rgba(PAL.hotHi, 0)); g2.addColorStop(1, rgba(mix(PAL.hotHi, '#FFFFFF', 0.4), 0.9 * a));
      cx2.fillStyle = g2; cx2.fillRect(tipX - tail * 0.4, y0 + hh * 0.3, tail * 0.4, Math.max(1, hh * 0.4));
    });
  }
  return [tipX, tipY];
}
/** 매끈한 윤곽(설계 모델) — 채운 덩어리 또는 점선 윤곽. */
function pawnSolid(stage, cx, bed, s, o = {}) {
  const c = stage.ctx, pr = M.profile(240), a = o.alpha ?? 1; if (a <= 0.01) return;
  const pts = pr.map(([r, z]) => [cx + r * s, bed - z * s]).concat(pr.slice().reverse().map(([r, z]) => [cx - r * s, bed - z * s]));
  withAlpha(c, a, () => {
    if (o.dash) { line(c, pts.concat([pts[0]]), o.color || PAL.cool, o.w || 2, {dash: [8, 7]}); return; }
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    c.fillStyle = slabFill(c, cx, 7, s); c.fill();
  });
}

// ---------------------------------------------------------------------------------------------------
// 프린터(앞모습): 양옆 기둥, 바닥판, 가로대(갠트리) + 머리(방열판·가열 블록·노즐), 위로 이어지는 필라멘트.
// o: {cx, bed, s, tip:[x,y] 노즐 끝, x0, x1(기둥), top(기둥 위 끝), hot(노즐 끝의 열 0..1)}
// ---------------------------------------------------------------------------------------------------
function printer(stage, o) {
  const c = stage.ctx, k = o.s / 45, x0 = o.x0 ?? 70, x1 = o.x1 ?? 1010, top = o.top ?? 300, bed = o.bed, [tx, ty] = o.tip;
  // 기둥
  for (const x of [x0 - 22, x1]) { rect(c, x, top, 22, bed + 70 - top, 4, PAL.body, PAL.border, 2); rect(c, x + 3, top + 4, 6, bed + 60 - top, 3, rgba('#3A3A40', 0.6)); }
  // 바닥판
  const bw = Math.min((x1 - x0) / 2 - 40, 10.5 * o.s);
  rect(c, o.cx - bw, bed, bw * 2, 22 * Math.max(0.7, k), 4, '#3B3D42', PAL.metalHi, 1.5);
  rect(c, o.cx - bw + 8, bed + 2, bw * 2 - 16, 5, 2, rgba('#6E7178', 0.7));
  rect(c, o.cx - 60 * k - 20, bed + 22 * Math.max(0.7, k), 120 * k + 40, 40, 4, PAL.body, PAL.border, 1.5);
  // 머리: 노즐 끝 위로 쌓아 올린 부품
  const nz = 26 * k, hb = {w: 92 * k, h: 46 * k}, hs = {w: 64 * k, h: 70 * k}, car = {w: 170 * k, h: 120 * k};
  const yNoz = ty - nz, yHb = yNoz - hb.h, yHs = yHb - hs.h, yCar = yHs - car.h * 0.75;
  // 필라멘트(위에서 내려옴, 한색)
  line(c, [[tx, o.filTop ?? 500], [tx, yCar + 10]], PAL.plastic, Math.max(3, 1.75 * 2.4 * k));
  // 가로대
  const gy = yCar + car.h * 0.35, gh = 34 * k;
  rect(c, x0, gy - gh / 2, x1 - x0, gh, 4, '#2E2F34', PAL.border, 1.5);
  rect(c, x0 + 4, gy - gh / 2 + 3, x1 - x0 - 8, gh * 0.25, 3, rgba('#4A4B52', 0.6));
  rect(c, tx - car.w / 2, yCar, car.w, car.h, 10 * k, '#25262B', PAL.border, 2);
  // 방열판(가로 날개)
  rect(c, tx - hs.w / 2, yHs, hs.w, hs.h, 3, '#55575C');
  for (let i = 1; i < 6; i++) line(c, [[tx - hs.w / 2, yHs + i * hs.h / 6], [tx + hs.w / 2, yHs + i * hs.h / 6]], '#2F3034', Math.max(1.5, 3 * k));
  // 가열 블록(뜨겁지만 빛나지 않는 금속 — 약간 데운 색)
  rect(c, tx - hb.w / 2, yHb, hb.w, hb.h, 4, mix('#6E6A64', PAL.hot, 0.18 * (o.hot ?? 1)), PAL.metalHi, 1.5);
  // 노즐(황동 원뿔)
  poly(c, [[tx - 22 * k, yNoz], [tx + 22 * k, yNoz], [tx + 6 * k, ty - 4 * k], [tx - 6 * k, ty - 4 * k]], '#A88A52', '#D9BE85', 1.2);
  // 노즐 끝의 열(빛) — 작게
  const hot = o.hot ?? 1;
  if (hot > 0.01) lit(stage, cx2 => {
    cx2.save(); cx2.globalAlpha *= hot;
    poly(cx2, [[tx - 9 * k, ty - 7 * k], [tx + 9 * k, ty - 7 * k], [tx + 5 * k, ty], [tx - 5 * k, ty]], rgba(PAL.hot, 0.95));
    circle(cx2, tx, ty - 2 * k, 3.2 * k + 1, rgba(mix(PAL.hotHi, '#FFFFFF', 0.5), 0.9));
    cx2.restore();
  });
  return {gy, yCar};
}

/** 층 계기: "층 n / N" (큰 숫자) */
function layerMeter(stage, x, y, n, N, a = 1, o = {}) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    K.uText(stage, o.label || '층', x, y - 52, {size: 28, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, `${Math.floor(n)}`, x, y, {role: 'display', size: o.size || 60, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
    K.uText(stage, `/ ${N}`, x, y + 38, {size: 28, weight: 500, color: PAL.muted, align: 'center', ...K.so});
  });
}

// ===================================================================================================
// hook — 결과 먼저: 빈 바닥판에서 체스 말이 층층이 솟아(빨리 감기, 층 0 → 100) 다 만들어졌다가, 되감아 빈 판으로. 그다음 첫 층.
// ===================================================================================================
const HK = {cx: 540, bed: 1238, s: 60};
function hook(stage, t, p, ctx) {
  const pl = P(ctx), n = at(pl.track.hook, t);
  const f1 = t > pl.first[0] ? lin(t, pl.first[0], pl.first[1]) : 0;
  const nn = t > pl.first[0] ? f1 * 0.999 : n;                   // 되감은 뒤에는 첫 층을 천천히 긋는다
  const tip = pawn(stage, {...HK, n: nn, hot: true}) || [HK.cx, HK.bed];
  printer(stage, {...HK, tip, top: 120, filTop: 80});
  const ff = t < FF.back + 0.3;
  layerMeter(stage, 840, 390, Math.round(n), 100, 1);
  K.note(stage, ff ? '빨리 감기' : '처음부터 다시', 840, 474, {alpha: 1, size: 24});
  if (ff) K.note(stage, '실제 약 20분 → 2초', 840, 504, {alpha: 1, size: 24});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]));
}

// ===================================================================================================
// origin — 깎아 내기 · 틀에 붓기(빼기·본뜨기) → 층을 더하는 적층 제조 → 연표 1984 · 1989 · 2009
// ===================================================================================================
const TL = {y: 1140, x0: 150, x1: 930, y0: 1980, y1: 2015};
const tx = yr => lerp(TL.x0, TL.x1, (yr - TL.y0) / (TL.y1 - TL.y0));
function timeline(stage, t, pl, a) {
  const c = stage.ctx; if (a <= 0.01) return;
  withAlpha(c, a, () => {
    line(c, [[TL.x0 - 20, TL.y], [TL.x1 + 10, TL.y]], PAL.grey, 3);
    for (let yr = 1980; yr <= 2010; yr += 10) { line(c, [[tx(yr), TL.y - 8], [tx(yr), TL.y + 8]], PAL.grey, 2); K.uText(stage, `${yr}`, tx(yr), TL.y + 40, {size: 24, color: PAL.muted, align: 'center'}); }
    for (const [yr, t0, lab] of [[1984, pl.o4Year, '1984 광조형 특허'], [1989, pl.o5Year, '1989 녹여 쌓기 특허'], [2009, pl.o6Year, '2009 특허 끝']]) {
      const q = fadeA(t, t0); if (q <= 0.01) continue;
      withAlpha(c, q, () => {
        circle(c, tx(yr), TL.y, 10, PAL.warm);
        const up = yr === 1989 ? 1 : 0;
        K.uText(stage, lab, tx(yr) + (yr === 2009 ? -10 : 0), TL.y - 26 - up * 34, {size: 26, weight: 700, color: PAL.warmHi, align: yr === 2009 ? 'right' : yr === 1984 ? 'left' : 'left', ...K.so});
      });
    }
  });
}
function origin(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '물건을 만드는 오래된 방법', '깎아 내거나, 틀에 부어 굳힌다'], [pl.o3 - 0.2, '1980년대', '반대로, 층을 한 장씩 쌓는다'],
    [pl.o4 - 0.2, '1984년 척 헐', '자외선에 굳는 액체를 한 층씩'], [pl.o5 - 0.2, '1989년 스콧 크럼프', '녹인 플라스틱을 짜내 쌓는다'], [pl.o6 - 0.2, '2009년 특허가 끝난 뒤', '집에서 쓰는 3D 프린터']]);
  // ---- s02: 깎기(왼쪽) · 틀(오른쪽)
  const a2 = 1 - smooth((t - pl.o3 + 0.3) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const s = 22, bed = 1080, lx = 300;
    const cut = prog(t, pl.o2Cut - 0.2, pl.o2Mold - 0.1);
    // 남은 덩어리: 깎인 만큼 투명해지고, 안의 체스 말이 드러난다
    rect(c, lx - 7.6 * s, bed - 20.6 * s, 15.2 * s, 20.6 * s, 4, rgba('#7C7A76', 0.95 * (1 - cut)), rgba(PAL.metalHi, 0.6 * (1 - cut)), 1.5);
    pawnSolid(stage, lx, bed, s, {alpha: 0.25 + 0.75 * cut});
    // 날(엔드밀): 덩어리 둘레를 위에서 아래로 내려가며 깎는다
    if (cut > 0 && cut < 1) {
      const zz = 20.6 * (1 - cut), side = Math.floor(cut * 10) % 2 ? 1 : -1, rr = M.radius(Math.max(0.05, Math.min(19.9, zz)));
      const ex = lx + side * (rr * s + 18), ey = bed - zz * s;
      rect(c, ex - 12, ey - 150, 24, 150, 4, '#8E8B86', PAL.metalHi, 1.5);
      for (let i = 0; i < 5; i++) line(c, [[ex - 12, ey - 20 - i * 26], [ex + 12, ey - 6 - i * 26]], '#5a5854', 2);
      for (let i = 0; i < 8; i++) {   // 부스러기: 깎인 자리에서 떨어진다(중력)
        const age = ((t * 3 + i * 0.37) % 1), x = ex + side * (10 + rnd(i) * 30), y = ey + age * age * 260;
        if (y < bed) poly(c, [[x, y], [x + 7, y + 3], [x + 2, y + 8]], rgba('#9A968F', 1 - age));
      }
    }
    rect(c, lx - 9 * s, bed, 18 * s, 14, 3, '#3B3D42');
    K.tagBox(stage, '깎아 내기', lx, 1150, {size: 30, alpha: fadeA(t, pl.o2Cut)});
    // 틀: 두 쪽 틀 안의 빈자리로 녹인 재료(빛)를 붓고 → 식어 굳음(한색)
    const rx = 780, mb = 1080, ms = 20;
    const pour = prog(t, pl.o2Pour - 0.1, pl.o2Set + 0.2), cool = prog(t, pl.o2Set, pl.o2Set + 1.4);
    const ma = fadeA(t, pl.o2Mold - 0.2);
    withAlpha(c, ma, () => {
      rect(c, rx - 170, mb - 21 * ms, 340, 21 * ms + 6, 6, '#4A4845', PAL.metalHi, 1.5);
      line(c, [[rx, mb - 21 * ms], [rx, mb + 6]], '#2A2927', 3);
      // 빈자리(틀 안쪽 모양)
      c.save(); c.beginPath(); const pr = M.profile(160);
      pr.forEach(([r, z], i) => { const x = rx + r * ms, y = mb - z * ms; i ? c.lineTo(x, y) : c.moveTo(x, y); });
      pr.slice().reverse().forEach(([r, z]) => c.lineTo(rx - r * ms, mb - z * ms)); c.closePath();
      c.fillStyle = '#141416'; c.fill(); c.clip();
      const lvl = mb - 20.6 * ms * pour;
      if (pour > 0.01) {
        c.fillStyle = mix(PAL.hot, PAL.plastic, cool); c.fillRect(rx - 8 * ms, lvl, 16 * ms, mb - lvl + 2);
      }
      c.restore();
      if (pour > 0.01 && cool < 0.98) lit(stage, cx2 => {
        cx2.save(); cx2.beginPath(); const pr2 = M.profile(160);
        pr2.forEach(([r, z], i) => { const x = rx + r * ms, y = mb - z * ms; i ? cx2.lineTo(x, y) : cx2.moveTo(x, y); });
        pr2.slice().reverse().forEach(([r, z]) => cx2.lineTo(rx - r * ms, mb - z * ms)); cx2.closePath(); cx2.clip();
        const lvl = mb - 20.6 * ms * pour; cx2.fillStyle = rgba(PAL.hot, 0.55 * (1 - cool)); cx2.fillRect(rx - 8 * ms, lvl, 16 * ms, mb - lvl + 2);
        cx2.restore();
      });
      // 붓는 줄기(빛)
      if (pour > 0.01 && pour < 0.97) lit(stage, cx2 => { line(cx2, [[rx, 560], [rx, mb - 20.6 * ms * pour]], rgba(PAL.hot, 0.9), 10); line(cx2, [[rx, 560], [rx, mb - 20.6 * ms * pour]], rgba(PAL.hotHi, 0.9), 4); });
      K.tagBox(stage, '틀에 붓기', rx, 1150, {size: 30, alpha: fadeA(t, pl.o2Mold)});
    });
  });
  // ---- s03: 층을 한 장씩 쌓는다(1 mm 판 20장으로 그림)
  const a3 = fadeA(t, pl.o3 - 0.1) * (1 - smooth((t - pl.o4 + 0.3) / 0.4));
  if (a3 > 0.01) withAlpha(c, a3, () => {
    const n = 20 * prog(t, pl.o3Stack - 0.1, pl.o3Name + 0.4);
    pawnSolid(stage, 540, 1120, 28, {dash: true, alpha: 0.6});
    pawn(stage, {cx: 540, bed: 1120, s: 28, h: 1, n});
    rect(c, 540 - 280, 1120, 560, 16, 3, '#3B3D42');
    K.tagBox(stage, '적층 제조 — 층을 쌓아 만든다', 540, 1190, {size: 30, alpha: fadeA(t, pl.o3Name), color: PAL.warm});
    K.note(stage, '그림은 1 mm 판 20장', 540, NOTE_Y, {alpha: fadeA(t, pl.o3Stack)});
  });
  // ---- s04~s06: 연표 + 그때의 그림
  const aT = fadeA(t, pl.o4 - 0.2);
  timeline(stage, t, pl, aT);
  const a4 = fadeA(t, pl.o4 - 0.1) * (1 - smooth((t - pl.o5 + 0.3) / 0.4));
  if (a4 > 0.01) withAlpha(c, a4, () => {        // 광조형: 통 속 액체 표면을 자외선 점이 그어 한 층을 굳힘
    const vx0 = 330, vx1 = 750, vy0 = 780, vy1 = 1010, sy = 820;
    rect(c, vx0, vy0, vx1 - vx0, vy1 - vy0, 6, null, PAL.metalHi, 3);
    rect(c, vx0 + 4, sy, vx1 - vx0 - 8, vy1 - sy - 4, 4, rgba(PAL.resin, 0.55));
    const q = lin(t, pl.o4Uv, pl.o4Patent + 0.3), sx = lerp(420, 660, (q * 3) % 1), row = Math.floor(q * 3);
    for (let r = 0; r < 3; r++) { const len = r < row ? 240 : r === row ? sx - 420 : 0; if (len > 0) rect(c, 420, sy + 2 + r * 10, len, 8, 2, PAL.plasticHi); }
    rect(c, 400, sy - 6 - 0, 280, 8, 2, '#55575C');
    const src = [540, 600];
    rect(c, 500, 570, 80, 34, 6, '#25262B', PAL.border, 1.5);
    if (q > 0 && q < 1) lit(stage, cx2 => {
      line(cx2, [src, [sx, sy + 2 + row * 10]], rgba(PAL.uv, 0.75), 6); line(cx2, [src, [sx, sy + 2 + row * 10]], rgba(mix(PAL.uv, '#FFFFFF', 0.5), 0.9), 2.4);
      circle(cx2, sx, sy + 6 + row * 10, 9, rgba(PAL.uv, 0.9)); circle(cx2, sx, sy + 6 + row * 10, 4, rgba('#E8EEFF', 0.95));
    });
    K.tagBox(stage, '자외선', 640, 640, {size: 26, alpha: fadeA(t, pl.o4Uv), color: PAL.cool});
    K.tagBox(stage, '빛에 굳는 액체', 540, 1060, {size: 26, alpha: fadeA(t, pl.o4Uv + 0.3)});
  });
  const a5 = fadeA(t, pl.o5 - 0.1) * (1 - smooth((t - pl.o6 + 0.3) / 0.4));
  if (a5 > 0.01) withAlpha(c, a5, () => {        // 녹여 짜내기: 노즐이 오가며 녹은 선(빛 → 식음)을 깐다
    const by = 1000, q = lin(t, pl.o5Melt, pl.o6 - 0.2), rows = 4, row = Math.min(rows - 1, Math.floor(q * rows)), u = (q * rows) % 1;
    rect(c, 330, by, 420, 14, 3, '#3B3D42');
    for (let r = 0; r <= row; r++) {
      const dir = r % 2 ? -1 : 1, len = r < row ? 1 : u, xa = dir > 0 ? 380 : 700, xb = xa + dir * 320 * len;
      rect(c, Math.min(xa, xb), by - 16 - r * 16, Math.abs(xb - xa), 15, 6, PAL.plastic);
    }
    const dir = row % 2 ? -1 : 1, nx = (dir > 0 ? 380 : 700) + dir * 320 * u, ny = by - 16 - row * 16;
    if (q > 0 && q < 1) lit(stage, cx2 => { const g = cx2.createLinearGradient(nx - dir * 90, 0, nx, 0); g.addColorStop(0, rgba(PAL.hot, 0)); g.addColorStop(1, rgba(PAL.hot, 0.95)); cx2.fillStyle = g; cx2.fillRect(Math.min(nx, nx - dir * 90), ny, 90, 15); });
    poly(c, [[nx - 26, ny - 50], [nx + 26, ny - 50], [nx + 8, ny - 2], [nx - 8, ny - 2]], '#A88A52', '#D9BE85', 1.2);
    rect(c, nx - 46, ny - 110, 92, 60, 6, '#6E6A64', PAL.metalHi, 1.5);
    line(c, [[nx, 600], [nx, ny - 110]], PAL.plastic, 7);
    K.tagBox(stage, '녹인 플라스틱', nx > 540 ? 360 : 720, 760, {size: 26, alpha: fadeA(t, pl.o5Melt)});
  });
  const a6 = fadeA(t, pl.o6 - 0.1);
  if (a6 > 0.01) withAlpha(c, a6, () => {        // 집에서 쓰는 프린터가 하나씩 늘어남(개수는 그림 — 실제 수가 아님)
    const N = 12, shown = Math.floor(N * lin(t, pl.o6Home, pl.o6Fast + 0.9));
    for (let i = 0; i < shown; i++) {
      const col = i % 4, row = Math.floor(i / 4), x = 250 + col * 190, y = 650 + row * 150;
      rect(c, x - 60, y - 50, 8, 100, 2, PAL.body, PAL.border, 1); rect(c, x + 52, y - 50, 8, 100, 2, PAL.body, PAL.border, 1);
      rect(c, x - 60, y - 30, 120, 10, 2, '#2E2F34', PAL.border, 1); rect(c, x - 14, y - 40, 28, 24, 3, '#25262B', PAL.border, 1);
      rect(c, x - 46, y + 40, 92, 8, 2, '#3B3D42');
      pawn(stage, {cx: x, bed: y + 40, s: 2.6, h: 1, n: 20});
    }
    K.note(stage, '그림의 대수는 실제 수가 아님', 540, NOTE_Y, {alpha: fadeA(t, pl.o6Home + 0.6)});
  });
}

// ===================================================================================================
// essence — 입체 → 얇은 단면으로 자름 → 벌어짐 → 아래부터 한 장씩 다시 쌓음 / 단면 하나 = 평면의 선
// ===================================================================================================
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, s = 30, bed = 1190;
  K.headList(stage, t, [[0, '3D 프린터의 원리', '입체를 얇은 단면으로 잘라 쌓는다'], [pl.e8 - 0.2, '그래서', '입체 → 평면에 선 긋기의 되풀이']]);
  const N = 20, hh = M.HEIGHT / N;
  const cut = prog(t, pl.e7Cut - 0.1, pl.e7Cut + 0.5);
  const spread = prog(t, pl.e7Cut + 0.3, pl.e7Up - 0.1) * (1 - 0);
  const re = lin(t, pl.e7Up, pl.e7End + 0.4);                      // 아래부터 다시 쌓기 0..1
  const shift = prog(t, pl.e8 - 0.1, pl.e8 + 0.8);                 // s08: 물건을 왼쪽으로
  const cx = lerp(540, 300, shift);
  if (cut < 0.02) { pawnSolid(stage, cx, bed, s); }
  else {
    const L = layersOf(1);
    for (let j = 0; j < N; j++) {
      const l = L[j];
      const restack = clamp(re * N - j);          // 0 → 벌어진 자리, 1 → 쌓인 자리
      const gap = 9 * spread * (1 - smooth(restack));
      const y0 = bed - l.z1 * s - j * gap, h2 = hh * s + 0.6;
      c.fillStyle = slabFill(c, cx, l.r, s); c.fillRect(cx - l.r * s, y0, 2 * l.r * s, h2);
      line(c, [[cx - l.r * s, y0], [cx + l.r * s, y0]], rgba('#000000', 0.35), 1.2);
      if (j === 3) { const ah = fadeA(t, pl.e8Plane - 0.4, 0.5); if (ah > 0.01) withAlpha(c, ah, () => rect(c, cx - l.r * s - 3, y0 - 1, 2 * l.r * s + 6, h2 + 2, 2, null, PAL.warm, 3)); }
    }
    // 자르는 선(한색 점선) — 위에서 아래로 훑음
    if (cut < 1) for (let j = 1; j < N; j++) { const y = bed - j * hh * s; if (y > lerp(560, bed, cut)) continue; line(c, [[cx - 260, y], [cx + 260, y]], rgba(PAL.cool, 0.8), 2, {dash: [6, 6]}); }
  }
  rect(c, cx - 260, bed, 520, 16, 3, '#3B3D42');
  const nShown = cut < 0.02 ? 0 : re > 0 ? Math.min(N, Math.ceil(re * N)) : N;
  if (t < pl.e8) { K.note(stage, '그림은 1 mm', 180, 800, {alpha: fadeA(t, pl.e7Cut)}); K.note(stage, '단면 20장', 180, 832, {alpha: fadeA(t, pl.e7Cut)}); }
  // s08: 단면 하나(아래에서 4번째)를 들어 평면도로 — 펜(노즐) 점이 테두리를 긋는다
  const a8 = fadeA(t, pl.e8Plane - 0.4, 0.5);
  if (a8 > 0.01) withAlpha(c, a8, () => {
    const L = layersOf(1), l = L[3], px = 780, py = 800, ps = 30, r = l.r * ps;
    const turn = prog(t, pl.e8Plane - 0.4, pl.e8Plane + 0.4), ry = lerp(hh * ps / 2, r, turn);
    c.beginPath(); c.ellipse(px, py, r, ry, 0, 0, Math.PI * 2); c.fillStyle = mix(PAL.plasticLo, PAL.plastic, 0.4 + 0.3 * turn); c.fill();
    line(c, [[cx + l.r * s + 14, bed - l.z1 * s + hh * s / 2], [px - r - 16, py]], rgba(PAL.warm, 0.6), 2, {dash: [6, 6]});
    const q = lin(t, pl.e8Line, pl.e8Repeat), loops = q * 3, ang = loops * Math.PI * 2;
    if (q > 0) {
      for (let k = 0; k < Math.min(3, Math.ceil(loops)); k++) {
        const rr = r - (k + 0.5) * 0.45 * ps * 1.0, end = Math.min(0.9995, loops - k);
        if (end > 0) { c.beginPath(); c.ellipse(px, py, rr, rr * ry / r, 0, -Math.PI / 2, -Math.PI / 2 + end * Math.PI * 2); c.strokeStyle = PAL.coolHi; c.lineWidth = 0.45 * ps * 0.9; c.stroke(); }
      }
      const k = Math.min(2, Math.floor(loops)), rr = r - (k + 0.5) * 0.45 * ps, a2 = -Math.PI / 2 + ang;
      if (q < 1) lit(stage, cx2 => { circle(cx2, px + rr * Math.cos(a2), py + rr * Math.sin(a2) * ry / r, 8, rgba(PAL.hot, 0.95)); circle(cx2, px + rr * Math.cos(a2), py + rr * Math.sin(a2) * ry / r, 3.5, '#FFE7CC'); });
    }
    K.tagBox(stage, '단면 하나 = 평면의 그림', px, py + r + 60, {size: 28, alpha: fadeA(t, pl.e8Plane)});
    K.tagBox(stage, '선을 긋는다', px, py - r - 50, {size: 28, alpha: fadeA(t, pl.e8Line), color: PAL.cool});
  });
  layerMeter(stage, 180, 700, nShown, N, fadeA(t, pl.e7Cut) * (1 - shift), {label: '단면'});
}

// ===================================================================================================
// slice — 슬라이서: 모델(높이 20 mm)을 0.2 mm 층 100장으로 자름 → 층 하나(15번째)의 경로: 바깥 벽 3바퀴 + 속 채움
// ===================================================================================================
const SL = {cx: 300, bed: 1180, s: 30, pick: 15, px: 770, py: 880, ps: 30};
function sliceScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, {cx, bed, s} = SL;
  K.headList(stage, t, [[0, '슬라이서 — 자르는 프로그램', '높이 2 cm → 0.2 mm 층 100장'], [pl.s10 - 0.2, '층마다', '노즐이 지나는 경로를 계산']]);
  pawnSolid(stage, cx, bed, s);
  rect(c, cx - 250, bed, 500, 16, 3, '#3B3D42');
  // 높이 자(물건과 같은 축척)
  const rx = 70; line(c, [[rx, bed], [rx, bed - 20 * s]], PAL.grey, 2);
  for (let z = 0; z <= 20; z += 5) { line(c, [[rx, bed - z * s], [rx + 12, bed - z * s]], PAL.grey, 2); K.uText(stage, `${z}`, rx + 18, bed - z * s + 9, {size: 24, color: PAL.muted}); }
  K.uText(stage, 'mm', rx + 4, bed - 20 * s - 22, {size: 24, color: PAL.muted});
  // 자르는 선 100개: '백 장으로'부터 아래 → 위로 훑는다
  const q = prog(t, pl.s9Cut - 0.3, pl.s9Cut + 1.2), L = layersOf(M.LAYER);
  for (let j = 1; j < L.length; j++) {
    if (j / L.length > q) break;
    const y = bed - L[j].z0 * s, r = Math.max(L[j].r, L[j - 1].r);
    line(c, [[cx - r * s - 6, y], [cx + r * s + 6, y]], rgba('#0C0D10', 0.55), 1.4);
  }
  if (q > 0 && q < 1) { const y = bed - q * 20 * s; line(c, [[cx - 240, y], [cx + 240, y]], PAL.cool, 3); }
  const nCut = Math.round(100 * q);
  // 큰 숫자 + 확대(0.2 mm)
  const aZ = fadeA(t, pl.s9Thick - 0.2) * (1 - smooth((t - pl.s10 + 0.4) / 0.4));
  if (aZ > 0.01) withAlpha(c, aZ, () => {
    const zx = SL.px, zy = 880, zr = 150;
    c.save(); c.beginPath(); c.arc(zx, zy, zr, 0, Math.PI * 2); c.fillStyle = '#16171A'; c.fill(); c.clip();
    for (let k = -3; k <= 3; k++) { const y = zy + k * 0.2 * 300; c.fillStyle = slabFill(c, zx - 60, 7, 30); c.fillRect(zx - zr, y, zr * 1.7, 0.2 * 300 - 2); }
    c.restore(); ring(c, zx, zy, zr, PAL.cool, 3);
    line(c, [[zx + 120, zy], [zx + 120, zy + 60]], PAL.warmHi, 3); line(c, [[zx + 108, zy], [zx + 132, zy]], PAL.warmHi, 3); line(c, [[zx + 108, zy + 60], [zx + 132, zy + 60]], PAL.warmHi, 3);
    K.uText(stage, '0.2 mm', zx, zy + zr + 46, {size: 32, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
    K.note(stage, '왼쪽 그림의 10배로 확대', zx, zy - zr - 22, {size: 24});
    line(c, [[cx + 6.6 * s, bed - 3 * s], [zx - zr, zy]], rgba(PAL.cool, 0.5), 2, {dash: [6, 6]});
  });
  layerMeter(stage, SL.px, 580, nCut, 100, fadeA(t, pl.s9Cut - 0.3) * (1 - smooth((t - pl.s10 + 0.4) / 0.4)), {label: '층', size: 72});
  // s10: 15번째 층을 골라(추적 고리) 위에서 본 경로
  const a10 = fadeA(t, pl.s10 - 0.3);
  if (a10 > 0.01) {
    const l = L[SL.pick - 1], y = bed - (l.z0 + l.z1) / 2 * s;
    withAlpha(c, a10, () => {
      rect(c, cx - l.r * s - 4, y - 5, 2 * l.r * s + 8, 10, 2, rgba(PAL.warm, 0.85));
      K.tracer(c, cx + l.r * s + 26, y, 18, 1);
      line(c, [[cx + l.r * s + 44, y], [SL.px - l.r * SL.ps - 20, SL.py]], rgba(PAL.warm, 0.55), 2, {dash: [6, 6]});
    });
    const path = M.layerPath(l.r, l.k), q2 = lin(t, pl.s10Path, pl.s10End + 1.2);
    const lenTot = drawPath(stage, path, SL.px, SL.py, SL.ps, q2, a10, false);
    withAlpha(c, a10, () => {
      K.uText(stage, `15번째 층`, SL.px, SL.py - l.r * SL.ps - 40, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
      K.uText(stage, `경로 ${Math.round(lenTot)} mm`, SL.px, SL.py + l.r * SL.ps + 56, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
    });
  }
}
/** 층 경로 그리기(위에서 본 평면). q = 0..1 그린 몫(벽 → 채움 순서). live 면 머리(노즐)와 막 나온 선을 빛으로. 돌려주는 것: 그려진 길이(mm). */
function drawPath(stage, path, px, py, ps, q, a = 1, live = true, hotCol = PAL.hot) {
  const c = stage.ctx, segs = [];
  for (const rr of path.walls) { const n = Math.max(24, Math.round(rr * 10)); for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + i / n * Math.PI * 2, a1 = -Math.PI / 2 + (i + 1) / n * Math.PI * 2; segs.push([[rr * Math.cos(a0), rr * Math.sin(a0)], [rr * Math.cos(a1), rr * Math.sin(a1)], 'w']); } }
  path.fill.forEach(([u, v], i) => segs.push(i % 2 ? [v, u, 'f'] : [u, v, 'f']));
  const lens = segs.map(([u, v]) => Math.hypot(u[0] - v[0], u[1] - v[1])), tot = lens.reduce((x, y) => x + y, 0);
  let left = tot * clamp(q), drawn = 0, head = null, trail = [];
  withAlpha(c, a, () => {
    // 층의 테두리(설계, 흐린 점선)
    ring(c, px, py, (path.walls[0] + M.LINE_W / 2) * ps, rgba(PAL.cool, 0.35), 1.5);
    c.lineCap = 'round';
    for (let i = 0; i < segs.length && left > 0; i++) {
      const [u, v, kind] = segs[i], f = Math.min(1, left / lens[i]); left -= lens[i]; drawn += lens[i] * f;
      const e = [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f];
      line(c, [[px + u[0] * ps, py + u[1] * ps], [px + e[0] * ps, py + e[1] * ps]], kind === 'w' ? PAL.plastic : PAL.plasticLo, M.LINE_W * ps * 0.78, {cap: 'butt'});
      head = e; trail.push([u, e]); if (trail.length > 40) trail.shift();
    }
  });
  if (live && head && q > 0 && q < 1) lit(stage, cx2 => {
    cx2.save(); cx2.globalAlpha *= a;
    let need = 3;                                   // 막 나온 마지막 약 3 mm 만 뜨겁다(식으며 꺼짐)
    for (let i = trail.length - 1; i >= 0 && need > 0; i--) {
      const [u, e] = trail[i], L = Math.hypot(e[0] - u[0], e[1] - u[1]), f = Math.min(1, need / Math.max(1e-6, L));
      const b = [e[0] + (u[0] - e[0]) * f, e[1] + (u[1] - e[1]) * f];
      line(cx2, [[px + b[0] * ps, py + b[1] * ps], [px + e[0] * ps, py + e[1] * ps]], rgba(hotCol, 0.35 + 0.5 * need / 3), M.LINE_W * ps * 0.7, {cap: 'butt'});
      need -= L;
    }
    circle(cx2, px + head[0] * ps, py + head[1] * ps, M.LINE_W * ps * 0.9, rgba(hotCol, 0.95)); circle(cx2, px + head[0] * ps, py + head[1] * ps, M.LINE_W * ps * 0.4, '#FFE7CC');
    cx2.restore();
  });
  return drawn;
}

// ===================================================================================================
// extrude — 노즐 속(확대 60 px/mm): 톱니바퀴가 1.75 mm 줄을 밀어 넣음 → 약 200 °C 가열 블록에서 녹음 → 0.4 mm 구멍 →
//           높이 0.2 mm 납작한 선. 부피 그대로: 줄 1 mm → 선 약 30 mm(같은 자 25 px/mm 위에서).
// ===================================================================================================
const XZ = {x: 400, s: 60, gearY: 560, hsY: 650, hbY: 790, nzY: 900, tip: 966};
function extrude(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, {x, s} = XZ;
  K.headList(stage, t, [[0, '재료', '지름 1.75 mm 플라스틱 줄'], [pl.x12 - 0.2, '톱니바퀴가 밀어 넣고', '달궈진 노즐 속에서 녹는다'], [pl.x13 - 0.2, '지름 0.4 mm 구멍으로', '높이 0.2 mm 납작한 선'], [pl.x14 - 0.2, '부피는 그대로', '줄 1 mm → 선 약 30 mm']]);
  const feedOn = smooth((t - pl.x12Push) / 0.4);
  // 줄이 들어간 길이(mm) — 톱니바퀴 회전과 같은 값. s12 부터 천천히, s14 의 '일 밀리미터'부터 정확히 1 mm.
  const fedSlow = Math.max(0, t - pl.x12Push) * 0.35 * feedOn;
  const fIn = lin(t, pl.x14In, pl.x14Out + 0.6);
  const fed = fedSlow + fIn * 1.0;
  const fw = M.FIL_D * s, heat = smooth((t - pl.x12Temp + 0.3) / 0.6);
  // 필라멘트: 위에서 내려옴(한색), 줄에 1 mm 마다 눈금(내려가며 줄이 들어가는 것이 보이게)
  const fTop = 440, melt0 = XZ.hbY + 10;
  rect(c, x - fw / 2, fTop, fw, melt0 - fTop, 0, PAL.plastic);
  rect(c, x - fw / 2, fTop, fw * 0.3, melt0 - fTop, 0, rgba(PAL.plasticHi, 0.5));
  for (let k = -10; k < 12; k++) { const y = fTop + ((k + fed) % 20) * s * 0.5 + 0; const yy = fTop + ((k * s + fed * s) % (melt0 - fTop + s)); if (yy > fTop && yy < melt0) line(c, [[x - fw / 2, yy], [x + fw / 2, yy]], rgba('#1E2A36', 0.35), 2); }
  // 1 mm 표지(s14): 줄의 한 마디를 따뜻하지 않은 흰 띠로 — '들어간 줄 1 mm'
  if (t > pl.x14In - 0.6) { const y = XZ.gearY - 30 * s / 60 + fIn * s; withAlpha(c, fadeA(t, pl.x14In - 0.6) * (1 - fadeA(t, pl.x14End + 0.2)), () => { rect(c, x - fw / 2 - 4, y - s, fw + 8, s, 2, rgba('#E9DFCF', 0.85)); }); }
  // 톱니바퀴 둘(줄을 양쪽에서 물고 돈다 — 회전각 = 들어간 길이 / 반지름)
  const gr = 52, ang = fed * s / gr;
  for (const sg of [-1, 1]) gear(c, x + sg * (fw / 2 + gr - 4), XZ.gearY, gr, sg * -ang);
  // 방열판 · 가열 블록 · 노즐(단면)
  rect(c, x - 120, XZ.hsY, 240, XZ.hbY - XZ.hsY - 10, 4, '#4B4D52');
  for (let i = 1; i < 6; i++) rect(c, x - 120, XZ.hsY + i * 22 - 6, 240, 8, 2, '#2F3034');
  rect(c, x - fw / 2 - 6, XZ.hsY, fw + 12, XZ.hbY - XZ.hsY, 2, '#1C1C20');
  rect(c, x - fw / 2, XZ.hsY, fw, XZ.hbY - XZ.hsY + 12, 0, PAL.plastic);
  rect(c, x - 150, XZ.hbY, 300, XZ.nzY - XZ.hbY, 6, mix('#6E6A64', PAL.hot, 0.22 * heat), PAL.metalHi, 1.5);
  poly(c, [[x - 70, XZ.nzY], [x + 70, XZ.nzY], [x + 16, XZ.tip - 4], [x - 16, XZ.tip - 4]], '#A88A52', '#D9BE85', 1.5);
  // 녹은 플라스틱(가열 블록 속 → 노즐 구멍) — 빛(열)
  const hole = M.NOZZLE * s / 2;
  const meltPath = [[x - fw / 2, XZ.hbY + 12], [x + fw / 2, XZ.hbY + 12], [x + fw / 2, XZ.nzY], [x + hole, XZ.tip], [x - hole, XZ.tip], [x - fw / 2, XZ.nzY]];
  poly(c, meltPath, mix(PAL.plastic, PAL.hot, heat));
  if (heat > 0.01) lit(stage, cx2 => { cx2.save(); cx2.globalAlpha *= heat; poly(cx2, meltPath, rgba(PAL.hot, 0.7)); poly(cx2, [[x - fw * 0.2, XZ.hbY + 30], [x + fw * 0.2, XZ.hbY + 30], [x + hole * 0.5, XZ.tip - 6], [x - hole * 0.5, XZ.tip - 6]], rgba(mix(PAL.hotHi, '#FFFFFF', 0.4), 0.7)); cx2.restore(); });
  // 바닥판과 선: 판이 왼쪽으로 지나가며(노즐이 오른쪽으로 가는 것과 같음) 납작한 선이 깔린다 — 나온 길이 = 들어간 길이 × 29.5
  const bedY = XZ.tip + M.LAYER * s, outMm = fed * M.stretch(), lineH = M.LAYER * s;
  rect(c, 60, bedY, 900, 20, 3, '#3B3D42', PAL.metalHi, 1);
  for (let k = 0; k < 14; k++) { const xx = 60 + ((k * 70 - outMm * s * 0.02 * 0) % 900 + 900) % 900; }
  const outPx = Math.min(x - 60, outMm * s);      // 화면 안에 보이는 만큼(확대 60 px/mm 라 30 mm 는 화면 밖까지)
  if (outPx > 1) {
    rect(c, x - outPx, XZ.tip, outPx, lineH, 0, PAL.plastic);
    const hotLen = Math.min(outPx, 150);
    lit(stage, cx2 => { const g = cx2.createLinearGradient(x - hotLen, 0, x, 0); g.addColorStop(0, rgba(PAL.hot, 0)); g.addColorStop(1, rgba(PAL.hot, 0.9)); cx2.fillStyle = g; cx2.fillRect(x - hotLen, XZ.tip, hotLen, lineH); });
  }
  // 이름표
  K.tagBox(stage, '필라멘트 1.75 mm', x + 210, 470, {size: 26, alpha: fadeA(t, pl.x11Fil) * (1 - fadeA(t, pl.x13 - 0.3))});
  K.tagBox(stage, '톱니바퀴', 160, XZ.gearY, {size: 26, alpha: fadeA(t, pl.x12Gear) * (1 - fadeA(t, pl.x14 - 0.3))});
  K.tagBox(stage, '구멍 0.4 mm', x + 200, XZ.tip - 36, {size: 26, alpha: fadeA(t, pl.x13Hole) * (1 - fadeA(t, pl.x14 - 0.3)), color: PAL.warm});
  K.tagBox(stage, '높이 0.2 mm', x - 230, XZ.tip - 46, {size: 26, alpha: fadeA(t, pl.x13Flat) * (1 - fadeA(t, pl.x14 - 0.3))});
  // 온도 계기(오른쪽 위)
  const aT = fadeA(t, pl.x12Temp - 0.2);
  if (aT > 0.01) withAlpha(c, aT * (1 - fadeA(t, pl.x13Flat - 0.4)), () => {
    K.uText(stage, '노즐 온도', 790, 640, {size: 28, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, `약 ${Math.round(20 + 180 * heat)} °C`, 790, 712, {role: 'display', size: 58, weight: 700, color: PAL.hotHi, align: 'center', ...K.so});
    K.note(stage, 'PLA 기준, 재료마다 다름', 790, 760, {size: 24});
  });
  // 단면 비교(같은 축척 60 px/mm): 줄 Ø1.75 대 선 0.45 × 0.2
  const aX = fadeA(t, pl.x13Flat - 0.2);
  if (aX > 0.01) withAlpha(c, aX, () => {
    const cx1 = 720, cx2 = 880, cy = 680;
    K.uText(stage, '같은 축척의 단면', 800, 590, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    circle(c, cx1, cy, fw / 2, PAL.plastic); ring(c, cx1, cy, fw / 2, PAL.plasticHi, 2);
    rect(c, cx2 - M.LINE_W * s / 2, cy - M.LAYER * s / 2, M.LINE_W * s, M.LAYER * s, M.LAYER * s / 2, PAL.plastic);
    K.uText(stage, '줄', cx1, cy + 90, {size: 26, weight: 700, color: PAL.ink, align: 'center'});
    K.uText(stage, '2.41 mm²', cx1, cy + 124, {size: 26, color: PAL.coolHi, align: 'center'});
    K.uText(stage, '선', cx2, cy + 90, {size: 26, weight: 700, color: PAL.ink, align: 'center'});
    K.uText(stage, '0.081 mm²', cx2, cy + 124, {size: 26, color: PAL.coolHi, align: 'center'});
    K.note(stage, '선 단면 = 폭 0.45 × 높이 0.2 mm', 800, 850, {size: 24});
    K.note(stage, '(양 끝이 둥근 꼴, 슬라이서 모형)', 800, 884, {size: 24});
  });
  // 같은 자(25 px/mm): 들어간 줄 대 나온 선
  const aR = fadeA(t, pl.x14Vol - 0.2);
  if (aR > 0.01) withAlpha(c, aR, () => {
    const r0 = 130, rs = 25, y1 = 1050, y2 = 1120, ry0 = 1165;
    line(c, [[r0, ry0], [r0 + 30 * rs, ry0]], PAL.grey, 2);
    for (let mm = 0; mm <= 30; mm += 5) { line(c, [[r0 + mm * rs, ry0 - 8], [r0 + mm * rs, ry0 + 8]], PAL.grey, 2); if (mm % 10 === 0) K.uText(stage, `${mm}`, r0 + mm * rs, ry0 + 36, {size: 24, color: PAL.muted, align: 'center'}); }
    K.uText(stage, 'mm', r0 + 30 * rs + 34, ry0 + 8, {size: 24, color: PAL.muted});
    rect(c, r0, y1 - M.FIL_D * rs / 2, Math.max(1, fIn) * rs * (fIn > 0 ? 1 : 0), M.FIL_D * rs, 3, PAL.plastic);
    rect(c, r0, y2 - M.LINE_W * rs / 2, fIn * M.stretch() * rs, M.LINE_W * rs, 3, PAL.plastic);
    K.uText(stage, `들어간 줄 ${fIn.toFixed(1)} mm`, r0 + 60, y1 + 10, {size: 28, weight: 700, color: PAL.ink, ...K.so});
    K.uText(stage, `나온 선 ${Math.round(fIn * M.stretch())} mm`, r0 + Math.max(60, fIn * M.stretch() * rs + 20) > 620 ? 620 : r0 + Math.max(60, fIn * M.stretch() * rs + 20), y2 - 22, {size: 28, weight: 700, color: PAL.ink, ...K.so});
    K.uText(stage, '약 30배', 830, y1 + 10, {role: 'display', size: 44, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeA(t, pl.x14Out), ...K.so});
  });
}
function gear(c, gx, gy, r, a) {
  const n = 14, pts = [];
  for (let i = 0; i < n * 2; i++) { const q = a + i / (n * 2) * Math.PI * 2, rr = i % 2 ? r : r - 9; pts.push([gx + rr * Math.cos(q), gy + rr * Math.sin(q)]); }
  poly(c, pts, '#77746E', PAL.metalHi, 1.5); circle(c, gx, gy, r * 0.32, '#3A3936'); circle(c, gx, gy, 6, '#1C1C20');
}

// ===================================================================================================
// layer — ① 붙는 법(확대): 뜨거운 새 선이 아래층 윗면을 다시 데워 사슬이 엉긴다 ② 한 층: 바깥 벽 3바퀴 + 성긴 격자
//         ③ 한 층이 끝나면 노즐 0.2 mm 위로 → 100번(층 계기 · 층 틱)
// ===================================================================================================
const LZ = {s: 200, x0: 120, y: 980};
function layerScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '층과 층이 붙는 법', '뜨거운 선이 아래층을 다시 데운다'], [pl.l16 - 0.2, '한 층 안에서', '바깥 벽 3바퀴, 속은 성긴 격자'], [pl.l17 - 0.2, '한 층이 끝나면', '노즐이 0.2 mm 올라가 다시']]);
  // ① 확대: 선 단면(0.45 × 0.2 mm)이 줄지어 쌓인 모습 — 아래 세 층, 위에 새 층
  const a1 = 1 - smooth((t - pl.l16 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const s = LZ.s, bw = M.LINE_W * s, bh = M.LAYER * s, cols = 8;
    const q = lin(t, pl.l15Move, pl.l15Bond + 0.8), nx = LZ.x0 + q * cols * bw;
    for (let row = 0; row < 3; row++) for (let i = 0; i < cols; i++) rect(c, LZ.x0 + i * bw + 2, LZ.y - (row + 1) * bh + 2, bw - 4, bh - 4, bh * 0.45, PAL.plastic);
    const topY = LZ.y - 3 * bh;
    // 새 선: 노즐이 지난 자리마다 하나씩 — 막 나온 것은 뜨겁고(빛) 식어 간다(지난 시간에 따라)
    for (let i = 0; i < cols; i++) {
      const xi = LZ.x0 + i * bw, laid = (nx - xi) / bw; if (laid <= 0) continue;
      const age = (q * cols - i) / cols * (pl.l15Bond + 0.8 - pl.l15Move), cool = clamp(age / 2.2);
      rect(c, xi + 2, topY - bh + 2, Math.min(1, laid) * (bw - 4), bh - 4, bh * 0.45, mix(PAL.hot, PAL.plastic, cool));
      // 맞닿은 면이 데워짐(아래층 윗부분이 따뜻해짐) — 시간에 따라 식음
      const warm = (1 - cool) * smooth((t - pl.l15Below + 0.2) / 0.4);
      if (warm > 0.02) {
        const g = c.createLinearGradient(0, topY - 4, 0, topY + bh * 0.5); g.addColorStop(0, rgba(PAL.hot, 0.75 * warm)); g.addColorStop(1, rgba(PAL.hot, 0));
        c.fillStyle = g; c.fillRect(xi + 2, topY - 2, Math.min(1, laid) * (bw - 4), bh * 0.5);
      }
      if (cool < 0.98) lit(stage, cx2 => { cx2.save(); cx2.globalAlpha *= (1 - cool) * a1; rect(cx2, xi + 2, topY - bh + 2, Math.min(1, laid) * (bw - 4), bh - 4, bh * 0.45, rgba(PAL.hot, 0.8)); cx2.restore(); });
      // 엉김(경계를 넘나드는 사슬) — '엉겨'부터, 데워진 동안만 늘어남
      const tangle = smooth((t - pl.l15Bond + 0.4) / 0.6) * Math.min(1, laid);
      if (tangle > 0.01) for (let k = 0; k < 4; k++) {
        const sx = xi + 14 + k * (bw - 28) / 3, amp = 5, len = 26 * tangle;
        const pts = []; for (let u = 0; u <= 10; u++) pts.push([sx + Math.sin(u * 1.4 + k) * amp, topY - len + u / 10 * len * 2]);
        line(c, pts, rgba(k % 2 ? PAL.coolHi : PAL.hotHi, 0.85), 2.5);
      }
    }
    // 노즐 끝(단면, 확대) — 구멍 0.4 mm = 80 px
    if (q < 1) {
      const ny = topY - bh;
      poly(c, [[nx - 120, ny - 200], [nx + 120, ny - 200], [nx + 40, ny - 4], [nx - 40, ny - 4]], '#A88A52', '#D9BE85', 1.5);
      lit(stage, cx2 => { poly(cx2, [[nx - 40, ny - 14], [nx + 40, ny - 14], [nx + 36, ny - 2], [nx - 36, ny - 2]], rgba(PAL.hot, 0.95)); });
      arrow(c, [nx + 140, ny - 120], [nx + 220, ny - 120], PAL.muted, 4);
    }
    K.tagBox(stage, '새 층', 895, LZ.y - 3.5 * M.LAYER * LZ.s, {size: 28, alpha: fadeA(t, pl.l15Hot), color: PAL.warm});
    K.tagBox(stage, '아래층', 895, LZ.y - 1.5 * M.LAYER * LZ.s, {size: 28, alpha: fadeA(t, pl.l15Below)});
    K.uText(stage, '맞닿은 면이 데워져 엉겨 붙음', 540, LZ.y + 150, {size: 28, weight: 700, color: PAL.hotHi, align: 'center', alpha: fadeA(t, pl.l15Bond), ...K.so});
    K.note(stage, '선 단면 확대(약 200배) — 엉김은 설명용 그림', 540, NOTE_Y, {alpha: fadeA(t, pl.l15Move)});
  });
  // ② 한 층(위에서 본 평면, 15번째 층): 노즐이 바깥 벽 3바퀴 → 속 채움 격자
  const a2 = fadeA(t, pl.l16 - 0.1) * (1 - smooth((t - pl.l17 + 0.3) / 0.4));
  if (a2 > 0.01) {
    const l = layersOf(M.LAYER)[14], path = M.layerPath(l.r, l.k), ps = 44, px = 540, py = 830;
    const segW = path.lenWalls, segF = path.lenFill, tot = segW + segF;
    const q = t < pl.l16Inside ? (segW / tot) * lin(t, pl.l16Wall - 0.2, pl.l16Inside) : segW / tot + (segF / tot) * lin(t, pl.l16Grid - 0.3, pl.l16End + 0.8);
    drawPath(stage, path, px, py, ps, q, a2, true);
    withAlpha(c, a2, () => {
      K.tagBox(stage, '바깥 벽 3바퀴', px, py - l.r * ps - 52, {size: 28, alpha: fadeA(t, pl.l16Wall)});
      K.tagBox(stage, '속 채움 약 20%', px, py + l.r * ps + 52, {size: 28, alpha: fadeA(t, pl.l16Grid), color: PAL.cool});
      K.note(stage, '맨 아래와 맨 위 몇 층은 꽉 채움', 540, 1190, {alpha: fadeA(t, pl.l16Grid + 0.5)});
      K.note(stage, '위에서 본 15번째 층(실제 지름 약 11 mm)', 540, NOTE_Y, {alpha: fadeA(t, pl.l16)});
    });
  }
  // ③ 앞에서 본 프린터: 층이 끝날 때마다 노즐이 0.2 mm 위로 — 15 → 100층
  const a3 = fadeA(t, pl.l17 - 0.1);
  if (a3 > 0.01) withAlpha(c, a3, () => {
    const n = at(pl.track.layer17, t), o = {cx: 540, bed: 1200, s: 30};
    const tip = pawn(stage, {...o, n, hot: true}) || [540, 1200];
    printer(stage, {...o, tip, top: 300, x0: 70, x1: 1010});
    layerMeter(stage, 190, 720, Math.floor(n), 100, 1);
    K.uText(stage, `노즐 높이 ${(Math.floor(n) * M.LAYER + M.LAYER).toFixed(1)} mm`, 190, 830, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.note(stage, t > pl.l17Hundred ? '빨리 감기' : '실제보다 빠르게', 190, 880, {size: 24});
  });
}

// ===================================================================================================
// support — 깃 아랫면(수평)은 아래층이 받치지 못한다: 받침 없이 쌓으면 처짐(모형) → 각도 자(수직에서 잼, 45°) →
//           되감아 받침을 함께 쌓음(받침은 몸통 위에서 시작) → 다 쌓은 뒤 떼어 냄
// ===================================================================================================
const SU = {cx: 540, bed: 1215, s: 36};
function support(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, {cx, bed, s} = SU;
  K.headList(stage, t, [[0, '허공에 나온 부분', '받쳐 주지 않으면 처진다'], [pl.u19 - 0.2, '약 45°보다 눕는 면 아래', '받침을 함께 쌓고, 나중에 뗀다']]);
  const n = at(pl.track.support, t), withSup = t >= pl.supOn;
  const drop = smooth((t - pl.supOff) / 0.7);
  const tip = pawn(stage, {cx, bed, s, n, hot: true, sup: withSup, supAlpha: 1 - drop, supDrop: drop * 60}) || [cx, bed];
  printer(stage, {cx, bed, s, tip, top: 300, x0: 70, x1: 1010});
  // 받침 없이 쌓은 깃(모형): 몸통 밖으로 나간 선이 아래로 처진다 — s18 동안만
  const sagA = (t > pl.u18Air + 0.4 ? 1 : 0) * (1 - smooth((t - pl.u19Later + 0.5) / 0.3));
  if (sagA > 0.01 && !withSup) withAlpha(c, sagA, () => {
    const z = M.COLLAR.z0, y = bed - z * s, r0 = M.radius(z - 0.1), r1 = M.COLLAR.r, sag = 46 * smooth((t - pl.u18Below) / 1.0);
    for (const sg of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16, xr = lerp(r0, r1, u); pts.push([cx + sg * xr * s, y - 4 + sag * u * u]); }
      line(c, pts, mix(PAL.hot, PAL.plastic, smooth((t - pl.u18Sag) / 0.8)), 7);
    }
    K.tagBox(stage, '받침 없이 쌓으면(모형)', cx, y + 120, {size: 28, alpha: fadeA(t, pl.u18Below), color: PAL.warm});
  });
  // 각도 자(s19 '사십오도보다'~'받침을'): 수직선 기준. 깃 아랫면 90°(받침 필요) · 머리 아래 원뿔 39°(그대로)
  const aA = fadeA(t, pl.u19Deg - 0.3) * (1 - smooth((t - pl.u19Later + 0.3) / 0.3));
  if (aA > 0.01) withAlpha(c, aA, () => {
    const ex = cx + M.COLLAR.r * s, ey = bed - M.COLLAR.z0 * s;
    line(c, [[ex, ey], [ex, ey + 130]], PAL.muted, 2, {dash: [6, 6]});
    c.beginPath(); c.moveTo(ex, ey); c.arc(ex, ey, 110, Math.PI / 2 - Math.PI / 4, Math.PI / 2); c.closePath(); c.fillStyle = rgba(PAL.cool, 0.28); c.fill();
    line(c, [[ex, ey], [ex + 110 * Math.cos(Math.PI / 4), ey + 110 * Math.sin(Math.PI / 4)]], PAL.cool, 3);
    line(c, [[ex, ey], [ex + 150, ey]], PAL.warm, 4);
    K.uText(stage, '45°까지는 그대로', ex + 40, ey + 180, {size: 26, weight: 700, color: PAL.coolHi, ...K.so});
    K.uText(stage, '수평 = 90° → 받침', ex + 30, ey - 22, {size: 26, weight: 700, color: PAL.warmHi, ...K.so});
  });
  layerMeter(stage, 170, 760, Math.floor(n), 100, 1);
  if (withSup) {
    K.tagBox(stage, drop > 0.3 ? '받침을 떼어 냄' : '받침', cx + M.COLLAR.r * s + 70, bed - 8 * s, {size: 28, alpha: fadeA(t, pl.supOn), color: PAL.cool});
    K.note(stage, '되감아 받침과 함께 다시 쌓음 — 실제보다 빠르게', 540, NOTE_Y, {alpha: fadeA(t, pl.supOn)});
  }
}

// ===================================================================================================
// compare — 층 두께 하나만 바꿈: 0.3 · 0.2 · 0.1 mm → 머리 윤곽의 계단(확대) · 층수 · 시간(모형 계산) / 크기를 5배로 하면
// ===================================================================================================
function compare(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '층 두께만 바꾸면', '얇을수록 매끈하지만 오래 걸린다'], [pl.c21 - 0.2, '선을 한 줄씩 긋기 때문에', '큰 물건은 몇 시간']]);
  const a1 = 1 - smooth((t - pl.c21 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const rows = [[0.3, TIME.h03], [0.2, TIME.h02], [0.1, TIME.h01]];
    rows.forEach(([h, tm], i) => {
      const y = 620 + i * 250, ps = 70, ox = 150, oy = y + 90;     // 머리 위쪽 왼편(z 16.9 → 20) 확대
      const stepA = fadeA(t, pl.c20Step - 0.3 + i * 0.25);
      c.save(); c.beginPath(); c.rect(ox - 10, y - 100, 360, 200); c.clip();
      rect(c, ox - 10, y - 100, 360, 200, 0, rgba('#15161A', 0.9));
      // 계단: 층마다 그 층 가운데 높이의 반지름까지 채움(오른쪽이 축)
      withAlpha(c, stepA, () => {
        for (let z0 = 0; z0 < M.HEIGHT; z0 += h) {
          const zc = z0 + h / 2; if (zc < 16.9 - 0.2 || zc > 20) continue;
          const r = M.radius(zc), yy = oy - (z0 + h - 16.9) * ps, xx = ox + 340 - r * ps;
          rect(c, xx, yy, r * ps + 20, h * ps + 0.6, 0, slabFill(c, ox + 340, r, ps));
          line(c, [[xx, yy], [ox + 360, yy]], rgba('#000', 0.25), 1);
        }
      });
      const pts = []; for (let z = 16.9; z <= 20; z += 0.05) pts.push([ox + 340 - M.radius(z) * ps, oy - (z - 16.9) * ps]);
      line(c, pts, PAL.cool, 2, {dash: [6, 5]});
      c.restore();
      ring(c, ox + 170, y, 0, PAL.grey, 0);
      rect(c, ox - 10, y - 100, 360, 200, 6, null, PAL.border, 2);
      K.uText(stage, `${h} mm`, 560, y - 40, {size: 34, weight: 700, color: PAL.ink, ...K.so});
      const cnt = fadeA(t, pl.c20Count - 0.2 + i * 0.15);
      K.uText(stage, `${tm.layers}장`, 760, y - 40, {size: 34, weight: 700, color: PAL.coolHi, alpha: cnt, ...K.so});
      const bar = lin(t, pl.c20Long - 0.6 + i * 0.2, pl.c20Long + 0.6 + i * 0.2), bw = 360 * tm.minutes / TIME.h01.minutes * bar;
      rect(c, 560, y + 4, 360, 30, 6, rgba('#0E0E10', 0.9), PAL.border, 1.5);
      if (bw > 1) rect(c, 563, y + 7, bw - 6, 24, 4, PAL.warm);
      K.uText(stage, fmtMin(tm.minutes), 560, y + 76, {size: 28, weight: 700, color: PAL.warmHi, alpha: smooth(bar * 3), ...K.so});
    });
    K.note(stage, '높이 2 cm 체스 말의 머리 윤곽(확대) · 시간은 모형 계산', 540, NOTE_Y, {alpha: fadeA(t, pl.c20)});
  });
  // s21: 같은 모양을 5배(높이 10 cm)로 — 같은 자 6 px/mm, 같은 시계(화면 1초 = 실제 40분)
  const a2 = fadeA(t, pl.c21 - 0.1);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const s = 5.8, bed = 1180, t0 = pl.c21 + 0.3, secPerMin = 1 / 40;
    const run = Math.max(0, t - t0) / secPerMin;           // 지난 '실제 분'
    const small = TIME.h02, big = TIME.palm;
    // 층 수는 모형의 층별 누적 시간표에서 거꾸로 찾는다(층마다 걸리는 시간이 다르다 — 시계와 물건이 같은 모형 시간)
    const nS = M.layersAt(small, run * 60), nB = M.layersAt(big, run * 60);
    rect(c, 120, bed, 860, 14, 3, '#3B3D42');
    pawn(stage, {cx: 260, bed, s, h: M.LAYER, n: nS});
    pawnSolid(stage, 650, bed, s * 5, {dash: true, alpha: 0.45});
    // 큰 물건: 같은 층 두께(0.2 mm)로 500장 — 그림은 5배 축척의 판으로
    const Lb = layersOf(M.LAYER, 5), nb = Math.floor(nB);
    for (let j = 0; j <= nb && j < Lb.length; j++) {
      const l = Lb[j], fr = j < nb ? 1 : nB - nb; if (fr <= 0) continue;          // 마지막은 지금 긋는 층(진행 비율만큼)
      c.fillStyle = slabFill(c, 650, l.r, s); c.fillRect(650 - l.r * s, bed - l.z1 * s, 2 * l.r * s * fr, l.z1 * s - l.z0 * s + 0.6);
    }
    K.uText(stage, '높이 2 cm', 260, 974, {size: 28, weight: 700, color: PAL.ink, align: 'center', ...K.so});
    K.uText(stage, fmtMin(small.minutes), 260, 1018, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: run >= small.minutes ? 1 : 0.3, ...K.so});
    K.uText(stage, '높이 10 cm(손바닥만 한 크기)', 650, 506, {size: 28, weight: 700, color: PAL.ink, align: 'center', ...K.so});
    K.uText(stage, fmtMin(big.minutes), 650, 552, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', alpha: run >= big.minutes ? 1 : 0.3, ...K.so});
    const el = Math.min(run, big.minutes);           // 지난 실제 시간(두 물건이 같은 시계)
    K.uText(stage, '지난 시간', 200, 640, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, `${Math.floor(el / 60)}:${String(Math.floor(el % 60)).padStart(2, '0')}`, 200, 712, {role: 'display', size: 60, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
    K.uText(stage, '시간:분', 200, 752, {size: 24, color: PAL.muted, align: 'center', ...K.so});
    K.note(stage, '같은 모양을 5배로 · 화면 1초 = 실제 40분 · 시간은 모형 계산', 540, 1232, {alpha: 1});
  });
}

// ===================================================================================================
// other — 다른 방식도 원리는 같다: 자외선에 굳는 액체(아래에서 빛 → 판이 올라감) / 금속 가루 + 레이저(가루 깔기 → 녹임)
// ===================================================================================================
function other(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '빛으로 굳히는 방식', '자외선이 단면 모양만 굳힌다'], [pl.r23 - 0.2, '금속 가루 + 레이저', '단면만 녹여 붙인다']]);
  // 왼쪽: 통 속 액체. 바닥 창 아래에서 자외선 점이 단면을 그어 굳히고, 판이 한 층씩 올라간다(물건은 판에 거꾸로 매달림)
  const aL = fadeA(t, pl.r22 - 0.1), qL = lin(t, pl.r22Uv - 0.3, pl.r23Rocket + 1.5);
  if (aL > 0.01) withAlpha(c, aL, () => {
    const cx = 290, vy0 = 860, vy1 = 1110, s = 10, N = 20, Lh = layersOf(1);
    const done = 3 + (N - 3) * qL, nn = Math.floor(done), f = done - nn;          // 굳은 층 수 · 지금 층의 진행
    const winY = vy1 - 8, plateY = winY - nn * s;                                     // 판은 굳은 층 수만큼 올라가 있다
    rect(c, cx - 160, vy0, 320, vy1 - vy0, 6, null, PAL.metalHi, 3);
    rect(c, cx - 156, vy0 + 40, 312, vy1 - vy0 - 44, 4, rgba(PAL.resin, 0.5));
    for (let j = 0; j < Math.min(nn, N); j++) { const l = Lh[j]; c.fillStyle = slabFill(c, cx, l.r, s); c.fillRect(cx - l.r * s, plateY + j * s, 2 * l.r * s, s + 0.6); }
    rect(c, cx - 110, plateY - 14, 220, 14, 3, '#55575C', PAL.metalHi, 1); line(c, [[cx, plateY - 14], [cx, 700]], '#55575C', 8);
    rect(c, cx - 156, vy1 - 6, 312, 6, 0, rgba('#CFE0F5', 0.35));                       // 바닥 창
    rect(c, cx - 40, vy1 + 40, 80, 30, 6, '#25262B', PAL.border, 1.5);                 // 자외선 광원(아래)
    if (nn < N && qL > 0 && qL < 1) {
      const l = Lh[nn], xa = cx - l.r * s, sx = xa + 2 * l.r * s * f, y = winY - s;
      rect(c, xa, y, sx - xa, s, 0, mix(PAL.resin, PAL.plasticHi, 0.6));
      lit(stage, cx2 => { line(cx2, [[cx, vy1 + 40], [sx, y + s / 2]], rgba(PAL.uv, 0.6), 5); line(cx2, [[cx, vy1 + 40], [sx, y + s / 2]], rgba('#E0E7FF', 0.8), 2); circle(cx2, sx, y + s / 2, 7, rgba(PAL.uv, 0.95)); circle(cx2, sx, y + s / 2, 3, '#F0F4FF'); });
    }
    K.tagBox(stage, '자외선', cx + 120, vy1 + 56, {size: 26, color: PAL.cool, alpha: fadeA(t, pl.r22Uv)});
    K.tagBox(stage, '빛에 굳는 액체', cx, 640, {size: 28, alpha: fadeA(t, pl.r22)});
  });
  // 오른쪽: 금속 가루 상자 — 밀대가 가루를 한 겹 깔고 → 레이저 점이 단면만 녹여 붙임 → 상자가 한 층 내려가 다시
  const aR = fadeA(t, pl.r23 - 0.1), qR = lin(t, pl.r23Powder, pl.r23Rocket + 1.5);
  if (aR > 0.01) withAlpha(c, aR, () => {
    const cx = 790, y0 = 900, y1 = 1110, wHalf = 150, ys = y0 + 30, lh = 8;
    const cyc = qR * 4, ph = cyc % 1, lay = Math.min(4, Math.floor(cyc));
    rect(c, cx - wHalf - 6, y0, wHalf * 2 + 12, y1 - y0, 4, '#2A2A2E', PAL.border, 2);
    for (let i = 0; i < 380; i++) { const x = cx - wHalf + rnd(i) * wHalf * 2, y = ys + rnd(i + 999) * (y1 - ys - 6); circle(c, x, y, 2.2, rgba('#8C877F', 0.75)); }
    for (let k = 0; k < lay; k++) rect(c, cx - 70, ys + lh * (lay - k), 140, lh - 1, 1, '#B9B5AE');        // 앞서 녹아 붙은 층들(가루 속)
    const sweep = ph < 0.3 ? ph / 0.3 : 1, blade = cx - wHalf + sweep * wHalf * 2;
    if (qR > 0 && qR < 1 && ph < 0.32) { rect(c, blade - 6, ys - 34, 12, 34, 3, '#B5B1AA'); poly(c, [[blade + 6, ys], [blade + 30, ys], [blade + 6, ys - 16]], rgba('#8C877F', 0.9)); }
    const melt = ph >= 0.3 && qR < 1 ? (ph - 0.3) / 0.7 : 0;
    if (melt > 0) {
      const lx = cx - 70 + 140 * melt;
      rect(c, cx - 70, ys, lx - cx + 70, lh - 1, 1, '#D9D3CA');
      lit(stage, cx2 => {
        const g = cx2.createLinearGradient(lx - 50, 0, lx, 0); g.addColorStop(0, rgba(PAL.laser, 0)); g.addColorStop(1, rgba(PAL.laser, 0.9));
        cx2.fillStyle = g; cx2.fillRect(Math.max(cx - 70, lx - 50), ys, Math.min(50, lx - cx + 70), lh - 1);
        line(cx2, [[cx, 660], [lx, ys]], rgba(PAL.laser, 0.55), 4); line(cx2, [[cx, 660], [lx, ys]], rgba('#FFE2C4', 0.8), 1.6);
        circle(cx2, lx, ys + 3, 8, rgba(PAL.laser, 0.95)); circle(cx2, lx, ys + 3, 3.5, '#FFF1E0');
      });
    }
    rect(c, cx - 36, 630, 72, 30, 6, '#25262B', PAL.border, 1.5);
    K.tagBox(stage, '레이저', cx - 130, 645, {size: 26, color: PAL.warm, alpha: fadeA(t, pl.r23Laser)});
    K.tagBox(stage, '금속 가루', cx, 1150, {size: 26, alpha: fadeA(t, pl.r23Powder)});
    K.tagBox(stage, '로켓 엔진 부품도', cx, 1208, {size: 28, alpha: fadeA(t, pl.r23Rocket), color: PAL.warm});
  });
}

// ===================================================================================================
// close — 결론 두 줄 + 끝 한 줄, 아래에 다 만들어진 체스 말(층 무늬)과 프린터
// ===================================================================================================
function close(stage, t, p, ctx) {
  const pl = P(ctx), o = {cx: 540, bed: 1200, s: 30};
  printer(stage, {...o, tip: [540 + 300, 760], top: 300, x0: 70, x1: 1010, hot: 0.6});   // 머리는 옆으로 비켜 섬 — 물건 뒤에
  pawn(stage, {...o, n: 100});
  K.closing(stage, K.fadeIn(t, pl.z24, 0.5), K.fadeIn(t, pl.z24 + 0.6, 0.5));
}

export const scenes = {hook, origin, essence, slice: sliceScene, extrude, layer: layerScene, support, compare, other, close};
