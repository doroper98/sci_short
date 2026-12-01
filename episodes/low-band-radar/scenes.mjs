// 61 저주파 레이더 — 스텔스기를 찾는 긴 파장
// Look grammar (2026-11-10): every moving thing is a link of one chain — the radar's wave leaves → it reaches the part (a 1 m metal
// rod = the fin's leading edge) → at 3 cm the rod reflects like a mirror, away from the radar; at 2 m the whole rod resonates and
// re-radiates in all directions → the echo returns to the radar → the echo gauge reads the computed value in the same frame.
// Condition changed one at a time with afterimages: wavelength (3 cm → 2 m → 20 m), the tilt (0° → 30°), the antenna width.
// Same ruler: the model airplane, the part and the wavelength bar share one scale (1 m = M.WS px); the zoom windows state their
// own scale. Patterns, echo values, currents, coat reflection and beam widths are computed in physics.mjs/model.mjs — nothing is
// placed by hand. Warm = the wave the radar sends, cool = the echo coming back. Matte: airplane, radar, coat layers, antenna.
// lit(): wave crests, rays, echo rings, the resonating current, beam edges — signals only.
import {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, ring, rect, withAlpha, lit, ensureGain, progressBar, poly} from '../../pipeline/render/index.mjs';
import * as M from './model.mjs';
import {hpbw as hpbwP} from './physics.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.38}};
export const events = [];
export const captionLayout = {};

const W = 1080, TAU = Math.PI * 2;
const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40',
  warm: '#FF8A2A', warmHi: '#F5A866', cool: '#5BA8F0', coolHi: '#A9D2FA',
  body: '#3D3E45', bodyHi: '#53545C', bodyLo: '#2A2B30', glass: '#22252B', intake: '#18191C', wing: '#4A4B53', fin: '#46474F', edge: '#8F9198',
  metal: '#7E838A', metalHi: '#9AA0A7', coat: '#5A4A3C', film: '#8C6A4C', ground: '#26262B', tower: '#55565D',
};
const CORE = c => mix(c, '#FFFFFF', 0.5);
const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
const win = (t, a, b, d = 0.35) => fadeIn(t, a, d) * fadeOut(t, b, d);
const fmt = (x, n = 0) => x.toLocaleString('en-US', {minimumFractionDigits: n, maximumFractionDigits: n});
/** 반사 단면적 표기(지수 없이, 유효숫자 2) */
const fmtS = s => (s >= 0.1 ? s.toFixed(2) : Number(s.toPrecision(2)).toFixed(Math.max(0, 1 - Math.floor(Math.log10(s))))) + ' m²';
/** 파장 표기 */
const fmtLam = lam => (lam < 0.1 ? `${fmt(lam * 100, lam < 0.095 ? 0 : 1)} cm` : lam < 1 ? `${fmt(lam * 100)} cm` : `${fmt(lam, lam < 9.5 ? 1 : 0).replace(/\.0$/, '')} m`);
const SLOWK = `전파 · 실제보다 약 ${fmt(Math.round(M.SLOW / 1e6) * 1e6 / 1e4)}만 배 느리게`;
const MODELK = '설명 모형 · 가상의 모형기(실제 기종 아님)';
const ROD_NOTE = '모형 · 부품 = 1 m 금속 막대 계산값';
const COAT_NOTE = '모형 · 4분의 1 파장 막(솔즈베리 막). 실제 흡수재는 여러 층이고 더 얇음';
const VHF = {f0: 30e6, f1: 300e6}; VHF.l0 = M.C / VHF.f1; VHF.l1 = M.C / VHF.f0;   // 1 m ~ 10 m

function unlitRect(stage, x, y, w, h, a = 1) {
  const g = ensureGain(stage), gc = g.ctx;
  if (a <= 0 || !g.dirty) return;
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.fillRect(x, y, w, h); gc.restore();
}
function uText(stage, s, x, y, o = {}) {
  const size = o.size || 28, w = stage.measure(s, o) + 20, al = o.align || 'left';
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x - 10;
  if ((o.alpha ?? 1) > 0) unlitRect(stage, x0, y - size * 0.8, w, size * 1.4, 1);
  return stage.text(s, x, y, o);
}
const note = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so, ...o});
function foot(stage, s, a = 1, y = 420) { if (a > 0 && s) withAlpha(stage.ctx, a, () => uText(stage, s, 540, y, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...so, maxWidth: 1000})); }
/** 계기(머리글 아래 한 줄): items = [[이름, 값, 색]] */
function gauge(stage, items, a = 1, y = 350) {
  if (a <= 0) return; const c = stage.ctx, n = items.length;
  withAlpha(c, a, () => items.forEach((it, i) => {
    const x = n === 1 ? 540 : n === 2 ? (i ? 790 : 290) : 200 + i * 340;
    note(stage, it[0], x, y - 26, {size: 24});
    uText(stage, it[1], x, y + 16, {role: 'display', size: 42, weight: 700, color: it[2] || PAL.ink, align: 'center', ...so});
  }));
}

// =====================================================================================================
// 무대: 레이더(왼쪽, 멀리) — 모형기(옆모습, 같은 자) — 파장 자
// =====================================================================================================
const wpt = ([x, y]) => [M.wx(x), M.wy(y)];
function plane(stage, a = 1, o = {}) {
  const c = stage.ctx, P = M.PLANE;
  withAlpha(c, a, () => {
    const body = P.body.map(wpt), ys = body.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, PAL.bodyHi); g.addColorStop(0.45, PAL.body); g.addColorStop(1, PAL.bodyLo);
    poly(c, P.wing.map(wpt), PAL.wing);
    poly(c, P.fin.map(wpt), PAL.fin);
    poly(c, body, g);
    poly(c, P.canopy.map(wpt), PAL.glass);
    poly(c, P.intake.map(wpt), PAL.intake);
    line(c, [P.body[0], P.body[3], P.body[7]].map(wpt), rgba(PAL.edge, 0.45), 2);     // 위쪽 모서리(면의 경계)
    line(c, [M.FB, M.FT], PAL.edge, 4);                                               // 꼬리날개 앞전 = 부품 막대
    if (o.tag) {
      line(c, [[M.FT[0] + 6, M.FT[1] - 6], [M.FT[0] + 40, M.FT[1] - 70]], rgba(PAL.ink, 0.7), 2);
      note(stage, o.tag, M.FT[0] + 40, M.FT[1] - 92, {size: 24, color: PAL.ink, align: 'right'});
    }
  });
}
function radarIcon(stage, a = 1, label = '레이더(멀리)') {
  const c = stage.ctx, x = M.RADAR_X, y = 770;
  withAlpha(c, a, () => {
    rect(c, x - 8, y - 6, 16, 120, 3, PAL.tower);
    c.save(); c.translate(x, y - 14); c.rotate(-0.25);
    c.beginPath(); c.ellipse(0, 0, 18, 46, 0, -Math.PI / 2, Math.PI / 2); c.fillStyle = PAL.metal; c.fill();
    c.restore();
    note(stage, label, x + 4, y + 140, {size: 24});
  });
}
/** 2 m(긴) 파면: tx 에 x = 0 을 떠난 평면파. 띠(무광 옅은 색)는 장의 세기, 마루의 가는 선만 빛(lit). */
function bands(stage, t, tx, lam, a = 1, y0 = 430, y1 = 1215) {
  const c = stage.ctx, xf = M.V * (t - tx), L = M.LPX(lam);
  if (xf <= 0 || a <= 0) return;
  const xr = Math.min(xf, W);
  c.save(); c.beginPath(); c.rect(0, y0, xr, y1 - y0); c.clip();
  const g = (al) => { const gg = c.createLinearGradient(0, y0, 0, y1); gg.addColorStop(0, rgba(PAL.warm, 0)); gg.addColorStop(0.08, rgba(PAL.warm, al)); gg.addColorStop(0.92, rgba(PAL.warm, al)); gg.addColorStop(1, rgba(PAL.warm, 0)); return gg; };
  withAlpha(c, a, () => {
    c.fillStyle = g(0.17); c.fillRect(0, y0, xr, y1 - y0);                 // 장이 지나는 곳 전체(음의 반 주기) — 무광 옅은 색
    for (let xc = xf; xc > -L; xc -= L) { c.fillStyle = g(0.14); c.fillRect(xc - L / 4, y0, L / 2, y1 - y0); }
  });
  c.restore();
  lit(stage, cc => { cc.save(); cc.beginPath(); cc.rect(0, y0 + 30, xr, y1 - y0 - 60); cc.clip();
    withAlpha(cc, a, () => { for (let xc = xf; xc > -L; xc -= L) { line(cc, [[xc, y0], [xc, y1]], rgba(PAL.warm, 0.75), 3); line(cc, [[xc, y0], [xc, y1]], rgba(CORE(PAL.warm), 0.7), 1.2); } });
    cc.restore(); }, {gain: 0.45});
}
/** 부품 막대의 전류(계산한 |I| 분포) — 빛 */
function rodCurrent(stage, p0, p1, cur, a, w = 9) {
  if (a <= 0) return;
  lit(stage, c => withAlpha(c, a, () => {
    const n = cur.length;
    for (let i = 0; i < n; i++) {
      const q0 = i / n, q1 = (i + 1) / n, x0 = lerp(p0[0], p1[0], q0), y0 = lerp(p0[1], p1[1], q0), x1 = lerp(p0[0], p1[0], q1), y1 = lerp(p0[1], p1[1], q1);
      line(c, [[x0, y0], [x1, y1]], rgba(PAL.cool, 0.25 + 0.75 * cur[i]), w * (0.35 + 0.65 * cur[i]), {cap: 'butt'});
      line(c, [[x0, y0], [x1, y1]], rgba(CORE(PAL.cool), cur[i]), w * 0.4 * cur[i], {cap: 'butt'});
    }
  }), {gain: 0.8});
}
/** 메아리 고리: 막대 가운데에서 thit 부터 λ 간격으로 퍼짐. 방향마다 밝기 = 계산한 무늬(로그) */
function echoRings(stage, t, thit, lam, pat, a = 1, rmax = 1150) {
  if (t <= thit || a <= 0) return;
  const L = M.LPX(lam), r0 = M.V * (t - thit), n = pat.pts.length;
  lit(stage, c => withAlpha(c, a, () => {
    c.save(); c.beginPath(); c.rect(0, 430, W, 800); c.clip();
    for (let r = r0; r > 0; r -= L) {
      if (r > rmax) continue;
      const fade = 1 - smooth((r - rmax * 0.7) / (rmax * 0.3));
      for (let i = 0; i < n; i++) {
        const al = M.logScale(pat.pts[i].s);
        if (al < 0.05) continue;
        ring(c, M.FINC[0], M.FINC[1], r, rgba(PAL.cool, 0.85 * fade * al * al), 3, pat.pts[i].ph - TAU / n / 2, pat.pts[i].ph + TAU / n / 2 + 0.005);
      }
    }
    c.restore();
  }), {gain: 0.5});
}
/** 3 cm 빛줄기: 레이더 쪽에서 와서 꼬리날개 앞전에 닿고, 계산한 거울 방향으로 튕겨 나감 */
function rays(stage, t, t0, a = 1, deg = M.ROD.tilt) {
  if (a <= 0) return;
  const c = stage.ctx, dir = M.mirrorGeo(deg), dv = [Math.cos(dir), Math.sin(dir)], xs = M.EDGE_X - 20;
  lit(stage, cc => withAlpha(cc, a, () => {
    cc.save(); cc.beginPath(); cc.rect(0, 440, W, 790); cc.clip();
    for (const q of [0.18, 0.38, 0.58, 0.78]) {
      const P = [lerp(M.FB[0], M.FT[0], q), lerp(M.FB[1], M.FT[1], q)], Lin = P[0] - xs, Lout = 520;
      line(cc, [[xs, P[1]], P, [P[0] + dv[0] * Lout, P[1] + dv[1] * Lout]], rgba(PAL.warm, 0.28), 2);
      const s0 = M.V * (t - t0);
      for (let s = s0 % 180; s < Lin + Lout; s += 180) {
        if (s < 0 || s > s0) continue;
        const seg = (u) => (u <= Lin ? [xs + u, P[1]] : [P[0] + dv[0] * (u - Lin), P[1] + dv[1] * (u - Lin)]);
        const u1 = Math.max(0, s - 60), pts = [seg(u1)]; if (u1 < Lin && s > Lin) pts.push(P); pts.push(seg(s));
        line(cc, pts, rgba(PAL.warm, 0.95), 4); line(cc, pts, rgba(CORE(PAL.warm), 0.8), 1.6);
      }
    }
    cc.restore();
  }), {gain: 0.6});
}
/** 파장 자(같은 자): 부품 1 m 와 지금의 파장 */
function ruler(stage, lam, a = 1, o = {}) {
  if (a <= 0) return;
  const c = stage.ctx, x = 330, y1 = 1120, y2 = 1178, px = M.LPX(lam), maxW = 590;
  withAlpha(c, a, () => {
    note(stage, '부품 1 m', x - 20, y1, {size: 24, color: PAL.ink, align: 'right'});
    rect(c, x, y1 - 6, M.WS, 12, 2, PAL.edge);
    note(stage, `파장 ${fmtLam(lam)}`, x - 20, y2, {size: 24, color: PAL.warmHi, align: 'right'});
    rect(c, x, y2 - 6, Math.max(2, Math.min(px, maxW)), 12, 2, PAL.warm);
    if (px > maxW) { line(c, [[x + maxW + 6, y2], [x + maxW + 40, y2]], PAL.warm, 4); poly(c, [[x + maxW + 52, y2], [x + maxW + 36, y2 - 10], [x + maxW + 36, y2 + 10]], PAL.warm); note(stage, '화면 밖까지', x + maxW - 80, y2 - 32, {size: 22}); }
    note(stage, o.scale || `같은 자 · 1 m = ${M.WS} px`, 920, y1, {size: 22, align: 'right'});
  });
}
/** 무대 전체. o: {long:{tx}, short:{t0, deg}, echo:{thit, pat, lam}, cur:{a, cur}, lam(자), meter:[값, a], tag, a} */
function world(stage, t, o = {}) {
  const a = o.a ?? 1;
  if (o.long) bands(stage, t, o.long.tx, o.long.lam ?? M.LAM_L, a * (o.long.a ?? 1));
  plane(stage, a, {tag: o.tag});
  if (o.cur) rodCurrent(stage, M.FB, M.FT, o.cur.cur, a * o.cur.a, 8);
  if (o.echo) echoRings(stage, t, o.echo.thit, o.echo.lam ?? M.LAM_L, o.echo.pat ?? M.PAT_L, a * (o.echo.a ?? 1));
  if (o.short) rays(stage, t, o.short.t0, a * (o.short.a ?? 1), o.short.deg);
  radarIcon(stage, a);
  if (o.lam) ruler(stage, o.lam, a);
}
/** 무대의 공진 세기(파면이 막대에 닿은 뒤 0.3초에 다 켜짐) */
const curOn = (t, touch) => smooth((t - touch) / 0.3);

// =====================================================================================================
// 확대 창: 1 m 막대와 산란 무늬(방향마다 메아리, 로그 눈금)
// =====================================================================================================
/** 무늬의 반지름(로그 눈금): 0.0001 m² 아래는 바닥(30 px), 100 m² 에서 290 px */
const RP = s => 30 + 230 * clamp(Math.log(Math.max(s, 1e-4) / 1e-4) / Math.log(1e6));   // 100 m² 에서 260 px
function patPath(c, pat, cx = M.ZC[0], cy = M.ZC[1]) {
  c.beginPath(); pat.pts.forEach((p, i) => { const r = RP(p.s), x = cx + r * Math.cos(p.ph), y = cy + r * Math.sin(p.ph); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath();
}
function zoomRod(stage, t, o = {}) {
  const c = stage.ctx, [cx, cy] = M.ZC, a = o.a ?? 1, deg = o.deg ?? M.ROD.tilt, pat = o.pat;
  if (a <= 0) return;
  withAlpha(c, a, () => {
    // 눈금 고리(계기): 0.0001 · 0.01 · 1 m²
    for (const s of [1e-2, 1]) { ring(c, cx, cy, RP(s), rgba(PAL.muted, 0.28), 1.5); note(stage, fmtS(s).replace(' m²', ''), cx + RP(s) * 0.71 + 6, cy + RP(s) * 0.71 + 10, {size: 20, align: 'left'}); }
    note(stage, 'm²', cx + RP(1) * 0.71 + 6, cy + RP(1) * 0.71 + 36, {size: 20, align: 'left'});
    // 잔상(앞 조건의 무늬)
    if (o.ghost) { patPath(c, o.ghost.pat); c.setLineDash([10, 8]); c.strokeStyle = rgba(PAL.coolHi, 0.55 * o.ghost.a); c.lineWidth = 2.5; c.stroke(); c.setLineDash([]); }
    // 무늬(면: 무광 옅은 색)
    if (pat) { patPath(c, pat); c.fillStyle = rgba(PAL.cool, 0.16); c.fill(); }
    // 들어오는 전파(왼쪽에서) 화살표
    line(c, [[cx - 330, cy], [cx - 190, cy]], PAL.warm, 4); poly(c, [[cx - 176, cy], [cx - 196, cy - 11], [cx - 196, cy + 11]], PAL.warm);
    note(stage, '← 레이더 쪽', cx - 320, cy - 34, {size: 22, align: 'left'});
  });
  if (pat) lit(stage, cc => withAlpha(cc, a, () => { patPath(cc, pat); cc.strokeStyle = rgba(PAL.cool, 0.9); cc.lineWidth = 2.5; cc.stroke(); }), {gain: 0.35});
  // 막대(무광 금속) — 1 m = RZ px
  const d = M.rodDir(deg), h = M.RZ / 2, p0 = [cx - d[0] * h, cy - d[1] * h], p1 = [cx + d[0] * h, cy + d[1] * h];
  withAlpha(c, a, () => { line(c, [p0, p1], PAL.metal, 8); line(c, [p0, p1], PAL.metalHi, 2.5); });
  if (o.cur) rodCurrent(stage, p0, p1, o.cur.cur, a * o.cur.a, 12);
}
/** 파장 막대(확대 창의 자) */
function zoomRuler(stage, lam, a = 1) {
  if (a <= 0) return;
  const c = stage.ctx, x = 230, y = 900, px = lam * M.RZ, maxW = 660;
  withAlpha(c, a, () => {
    note(stage, `막대 1 m`, x - 16, y - 34, {size: 22, color: PAL.ink, align: 'right'}); rect(c, x, y - 40, M.RZ, 10, 2, PAL.metal);
    note(stage, `파장 ${fmtLam(lam)}`, x - 16, y, {size: 22, color: PAL.warmHi, align: 'right'});
    rect(c, x, y - 5, Math.max(2, Math.min(px, maxW)), 10, 2, PAL.warm);
    if (px > maxW) poly(c, [[x + maxW + 22, y], [x + maxW + 4, y - 11], [x + maxW + 4, y + 11]], PAL.warm);
    note(stage, `확대 창 · 1 m = ${M.RZ} px`, 940, y - 34, {size: 20, align: 'right'});
  });
}

// =====================================================================================================
// 메아리 곡선(계기): 가로 = 파장(로그), 세로 = 레이더 쪽 메아리(로그) — 같은 1 m 막대, 기울기 25~35° 평균
// =====================================================================================================
const CV = {x0: 150, x1: 930, y0: 950, y1: 1196, s0: 1e-6, s1: 10};
const cvX = lam => lerp(CV.x0, CV.x1, M.lamToU(lam));
const cvY = s => lerp(CV.y1, CV.y0, Math.log(Math.max(s, CV.s0) / CV.s0) / Math.log(CV.s1 / CV.s0));
function curvePanel(stage, lamNow, o = {}) {
  const c = stage.ctx, a = o.a ?? 1;
  if (a <= 0) return;
  withAlpha(c, a, () => {
    rect(c, CV.x0 - 10, CV.y0 - 14, CV.x1 - CV.x0 + 20, CV.y1 - CV.y0 + 28, 6, 'rgba(20,20,23,0.72)', PAL.border, 2);
    if (o.vhf) { const xa = cvX(VHF.l0), xb = cvX(VHF.l1); rect(c, xa, CV.y0 - 12, xb - xa, CV.y1 - CV.y0 + 24, 0, rgba(PAL.warm, 0.13 * o.vhf)); note(stage, '저주파 레이더(VHF) 1~10 m', (xa + xb) / 2, CV.y1 - 16, {size: 22, color: PAL.warmHi, alpha: o.vhf}); }
    for (const [lam, s] of [[0.03, '3 cm'], [0.3, '30 cm'], [3, '3 m'], [30, '30 m']]) { const x = cvX(lam); line(c, [[x, CV.y1 + 4], [x, CV.y1 + 14]], PAL.muted, 2); note(stage, s, x, CV.y1 + 28, {size: 20}); }
    for (const [s, l] of [[1e-4, '0.0001'], [1e-2, '0.01'], [1, '1 m²']]) { const y = cvY(s); line(c, [[CV.x0, y], [CV.x1, y]], rgba(PAL.muted, 0.18), 1); note(stage, l, CV.x0 + 6, y - 14, {size: 18, align: 'left'}); }
    const pts = M.CURVE_PTS.map(p => [cvX(p[0]), cvY(p[1])]);
    line(c, pts, PAL.coolHi, 3.5);
    note(stage, o.name || '1 m 막대의 메아리', CV.x0 + 8, CV.y0 + 16, {size: 22, color: PAL.coolHi, align: 'left'});
    note(stage, '파장 →', CV.x1 - 4, CV.y0 + 16, {size: 20, align: 'right', alpha: o.vhf ? 0 : 1});
    // 영역 이름(막대 길이 L 에서 계산한 자리)
    if (o.regions) withAlpha(c, o.regions, () => {
      note(stage, '거울처럼', cvX(M.ROD.L / 12), cvY(M.echoAtLam(M.ROD.L / 12)) - 64, {size: 22, color: PAL.ink});
      note(stage, '공진', cvX(M.PEAK.lam), cvY(M.PEAK.s) - 26, {size: 22, color: PAL.ink});
      note(stage, '레일리', cvX(M.ROD.L * 12), cvY(M.echoAtLam(M.ROD.L * 12)) - 40, {size: 22, color: PAL.ink});
    });
    if (o.ghost != null) { const gx = cvX(o.ghost), gy = cvY(M.echoAtLam(o.ghost)); ring(c, gx, gy, 9, rgba(PAL.warmHi, 0.7), 2.5); }
    if (lamNow) { const x = cvX(lamNow), y = cvY(M.echoAtLam(lamNow)); line(c, [[x, CV.y0], [x, CV.y1]], rgba(PAL.warm, 0.5), 2, {dash: [6, 6]}); circle(c, x, y, 10, PAL.warm); circle(c, x, y, 4, CORE(PAL.warm)); }
  });
}

// =====================================================================================================
// 칠 확대 창: 금속 겉면 위 7.5 mm 에 띄운 저항막(솔즈베리 막). 위에서 파면이 내려오고, 되돌아가는 파면의 세기 = 계산값
// =====================================================================================================
const CO = {x0: 180, x1: 900, y0: 480, film: 930}; CO.metal = CO.film + M.COAT_D * 100 * M.CZ;
function coat(stage, t, t0, lam, a = 1) {
  if (a <= 0) return;
  const c = stage.ctx, L = lam * 100 * M.CZ, refl = lam < 0.1 ? M.COAT.s : M.COAT.l, yf = M.VC * (t - t0) + CO.y0;
  withAlpha(c, a, () => {
    rect(c, CO.x0, CO.metal, CO.x1 - CO.x0, 70, 0, PAL.metal); rect(c, CO.x0, CO.metal, CO.x1 - CO.x0, 6, 0, PAL.metalHi);
    rect(c, CO.x0, CO.film, CO.x1 - CO.x0, CO.metal - CO.film, 0, rgba(PAL.coat, 0.55));
    rect(c, CO.x0, CO.film - 3, CO.x1 - CO.x0, 6, 0, PAL.film);
    note(stage, '금속 겉면', CO.x0 + 10, CO.metal + 40, {size: 22, color: PAL.ink, align: 'left'});
    note(stage, '칠(전파를 열로 바꾸는 막)', CO.x0 + 10, CO.film - 30, {size: 22, color: PAL.ink, align: 'left'});
    // 간격 표시
    const xg = CO.x1 - 40; line(c, [[xg, CO.film], [xg, CO.metal]], PAL.ink, 2); line(c, [[xg - 8, CO.film], [xg + 8, CO.film]], PAL.ink, 2); line(c, [[xg - 8, CO.metal], [xg + 8, CO.metal]], PAL.ink, 2);
    note(stage, `${fmt(M.COAT_D * 1000, 1)} mm = ${fmtLam(M.LAM_S)} ÷ 4`, xg - 16, CO.film - 30, {size: 22, color: PAL.warmHi, align: 'right'});
    note(stage, `확대 창 · 1 cm = ${M.CZ} px`, CO.x1, CO.metal + 100, {size: 20, align: 'right'});
    note(stage, `↓ 들어오는 전파 · 파장 ${fmtLam(lam)}`, CO.x0 + 10, CO.y0 + 20, {size: 22, color: PAL.warmHi, align: 'left'});
    // 긴 파장: 창 전체가 장의 한 부분 — 옅은 띠
    if (L > (CO.film - CO.y0) * 2) {
      const ph = TAU * (M.VC * (t - t0)) / L, al = 0.06 + 0.06 * (0.5 + 0.5 * Math.cos(ph));
      if (yf > CO.y0) { rect(c, CO.x0, CO.y0, CO.x1 - CO.x0, Math.min(yf, CO.film) - CO.y0, 0, rgba(PAL.warm, al)); if (yf > CO.film) rect(c, CO.x0, CO.y0, CO.x1 - CO.x0, CO.film - CO.y0, 0, rgba(PAL.cool, 0.06 * refl)); }
      note(stage, `${fmtLam(lam)} = 이 창 높이의 약 ${fmt(Math.round(L / (CO.film - CO.y0)))}배`, 540, CO.y0 + 70, {size: 24, color: PAL.warmHi, alpha: fadeIn(t, t0 + 0.5, 0.4)});
    }
  });
  // 짧은 파장: 마루 선이 내려옴(난색), 되돌아가는 마루(한색)의 세기 = 반사 세기
  if (L < (CO.film - CO.y0) * 2) lit(stage, cc => withAlpha(cc, a, () => {
    for (let y = yf; y > CO.y0 - L; y -= L) { if (y < CO.y0 || y > CO.film) continue; line(cc, [[CO.x0, y], [CO.x1, y]], rgba(PAL.warm, 0.8), 3); line(cc, [[CO.x0, y], [CO.x1, y]], rgba(CORE(PAL.warm), 0.7), 1.2); }
    const back = yf - CO.film;                                           // 막에 닿은 뒤 위로 되돌아간 거리
    if (back > 0 && refl > 1e-3) for (let y = CO.film - back % L; y > CO.y0; y -= L) line(cc, [[CO.x0, y], [CO.x1, y]], rgba(PAL.cool, 0.9 * Math.sqrt(refl)), 3);
    if (yf > CO.film) line(cc, [[CO.x0, CO.film], [CO.x1, CO.film]], rgba(PAL.warm, 0.6 * (1 - refl)), 4);   // 막이 데워짐(흡수한 에너지)
  }), {gain: 0.5});
  // 되돌아가는 세기 막대(계산값)
  const ba = fadeIn(t, t0 + (CO.film - CO.y0) / M.VC, 0.4) * a;
  if (ba > 0) withAlpha(c, ba, () => {
    const x = 300, y = 1150, w = 480;
    note(stage, '되돌아가는 세기', x - 16, y, {size: 24, color: PAL.ink, align: 'right'});
    rect(c, x, y - 12, w, 24, 4, 'rgba(20,20,23,0.8)', PAL.border, 2); rect(c, x, y - 12, Math.max(2, w * refl), 24, 4, PAL.cool);
    uText(stage, `${refl < 0.001 ? '0' : fmt(refl * 100, 1)}%`, x + w + 20, y + 2, {role: 'display', size: 40, weight: 700, color: PAL.coolHi, align: 'left', ...so});
  });
}

// =====================================================================================================
// 빔 무대(거리 축척 — 모형기는 점)
// =====================================================================================================
function fan(stage, half, col, a, R = 1250, ang = M.BA) {
  if (a <= 0) return;
  const c = stage.ctx, [x, y] = M.BR;
  const clip = cc => { cc.beginPath(); cc.rect(0, 450, 960, 780); cc.clip(); };
  withAlpha(c, a, () => { c.save(); clip(c); c.beginPath(); c.moveTo(x, y); c.arc(x, y, R, -ang - half, -ang + half); c.closePath(); c.fillStyle = rgba(col, 0.13); c.fill(); c.restore(); });
  lit(stage, cc => withAlpha(cc, a, () => {
    cc.save(); clip(cc);
    for (const s of [-1, 1]) line(cc, [[x, y], [x + R * Math.cos(-ang + s * half), y + R * Math.sin(-ang + s * half)]], rgba(col, 0.85), half < 0.01 ? 2.5 : 2);
    if (half < 0.01) line(cc, [[x, y], [x + R * Math.cos(-ang), y + R * Math.sin(-ang)]], rgba(CORE(col), 0.8), 1.2);
    cc.restore();
  }), {gain: 0.4});
}
function beamGround(stage, a = 1, lab = '레이더') {
  const c = stage.ctx, [x, y] = M.BR;
  withAlpha(c, a, () => {
    rect(c, 60, y + 20, 880, 4, 0, PAL.ground);
    rect(c, x - 34, y - 6, 68, 26, 4, PAL.tower); rect(c, x - 40, y - 16, 80, 12, 3, PAL.metal);
    note(stage, lab, x, y + 58, {size: 24});
  });
}
function dotPlane(stage, a = 1, glow = 0) {
  const c = stage.ctx, [x, y] = M.BDOT;
  withAlpha(c, a, () => { circle(c, x, y, 9, PAL.body); ring(c, x, y, 9, PAL.edge, 2); note(stage, '모형기(점)', x + 18, y - 26, {size: 22, align: 'left'}); });
  if (glow > 0) lit(stage, cc => withAlpha(cc, glow, () => ring(cc, x, y, 16, rgba(PAL.cool, 0.9), 3)), {gain: 0.5});
}

// =====================================================================================================
// 포스터(0초 = 썸네일): 흰 물음 위, 주제어(저주파 레이더)가 가장 크게. 답은 쓰지 않는다.
// =====================================================================================================
const POSTER = {q: [`${fmt(M.LAM_S * 100)} cm 파장에 숨는 스텔스기,`, `${fmt(M.LAM_L)} m 파장은 어떻게 찾을까?`], a: '저주파 레이더', qy: 150, ay: 350, QS: 58, AS: 124};
function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 90, yBot = POSTER.ay + POSTER.AS * 0.45 + 26;
  if (q < 1) unlitRect(stage, 0, 50, W, yBot - 50, 1);
  if (q < 1) withAlpha(c, 1 - q, () => {
    const g = c.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.2, 'rgba(9,9,11,0.55)'); g.addColorStop(0.85, 'rgba(9,9,11,0.55)'); g.addColorStop(1, 'rgba(9,9,11,0)');
    c.fillStyle = g; c.fillRect(0, yTop, W, yBot - yTop);
  });
  const sh = 'rgba(0,0,0,0.92)', s1 = lerp(POSTER.QS, 44, q), LH = POSTER.QS * 1.3 * (1 - smooth((q - 0.3) / 0.7));
  if (q <= 0.55) POSTER.q.forEach((s, i) => stage.text(s, 540, lerp(POSTER.qy + i * LH, 228, q), {role: 'display', weight: 700, size: s1, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22, maxWidth: 1000}));
  else withAlpha(c, 1 - smooth((q - 0.55) / 0.45), () => stage.text(POSTER.q.join(' '), 540, lerp(POSTER.qy, 228, q), {role: 'display', weight: 700, size: s1, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22, maxWidth: 1000}));
  const sa = lerp(POSTER.AS, 40, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, 300, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.01 * sa, maxWidth: 1020}));
}

// =====================================================================================================
// 머리글
// =====================================================================================================
function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, 112, W, 160, 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, 146, {role: 'display', weight: 500, size: 28, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, 174], [575, 174]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, 228, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}
let PLAN = null, PLAN_TL = null;
export function runs(tl) { if (PLAN_TL !== tl) { PLAN = M.plan(tl); PLAN_TL = tl; } return PLAN; }
const PATK = '1 m 막대 · 방향마다 메아리(로그 눈금, 0.0001 m² 아래는 바닥)';
function titleList(id, ctx) {
  const R = runs(ctx.tl), a = (s, o = -0.4) => ctx.tl.at(s) + o;
  switch (id) {
    case 'hook': return [[-Infinity, SLOWK], [R.hook.rw0, '되감기'], [R.hook.rw1 + 0.2, `${fmtLam(M.LAM_S)} 파장 · 빛줄기로 그림(파면은 너무 촘촘함)`], [R.morph[1], `${fmtLam(M.LAM_S)} 파장 · 빛줄기로 그림(파면은 너무 촘촘함)`, '스텔스기와 파장']];
    case 'origin': return [[-Infinity, SLOWK, '초기 레이더의 긴 파장'], [R.year - 0.3, '모서리 확대 · 설명 모형', '모서리에서 흩어지는 전파'], [a('s04'), '면마다 튕겨 나가는 방향', '메아리를 덜 돌려보내는 모양']];
    case 'essence': return [[-Infinity, PATK, '크기 ÷ 파장'], [a('s06'), PATK, '거울처럼 튕김'], [R.toL0 - 0.3, PATK, '짧은 파장에 맞춘 모양']];
    case 'short': return [[-Infinity, `${fmtLam(M.LAM_S)} 파장 · 빛줄기로 그림`, '자리를 정확히 짚는 레이더'], [R.tilt0 - 0.5, PATK, '면을 기울이면'], [a('s10'), `칠 · 파면 실제보다 약 ${fmt(Math.round(M.SLOW_COAT / 1e8) * 1e8 / 1e8)}억 배 느리게`, '4분의 1 파장 칠']];
    case 'long': return [[-Infinity, SLOWK, '파장 2 m'], [a('s13'), PATK, '공진'], [a('s14'), SLOWK, '레이더로 돌아온 메아리'], [a('s15'), '칠 확대 창 · 같은 칠, 파장 2 m', '칠이 너무 얇다'], [a('s16'), '같은 1 m 막대 · 파장만 바꿈', '너무 길면'], [a('s17'), '같은 1 m 막대 · 파장만 바꿈', '미터 단위의 파장']];
    case 'beam': return [[-Infinity, '모형 · 폭 5 m 균일 개구 · 거리 축척(모형기는 점)', '같은 안테나, 다른 파장'], [a('s19'), '모형 · 빔 폭 ∝ 파장 ÷ 안테나 폭', '같은 폭을 내려면'], [a('s20'), '모형 · 폭 5 m 균일 개구', '어디인지는 흐리게']];
    case 'track': return [[-Infinity, '회전 빠르기는 설명용 · 메아리는 1 m 막대 계산값', '찾는 레이더'], [a('s22'), '회전 빠르기는 설명용 · 메아리는 1 m 막대 계산값', '정확히 짚는 레이더'], [a('s23'), '메아리는 1 m 막대 계산값', '덜 보이는 비행기']];
    case 'close': return [[-Infinity, SLOWK, '부품만큼 긴 파장']];
  }
  return [[-Infinity, '', '']];
}
function captionBand(c) { const g = c.createLinearGradient(0, 1236, 0, 1920); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.45)'); g.addColorStop(0.4, 'rgba(8,8,10,0.35)'); g.addColorStop(0.65, 'rgba(8,8,10,0.12)'); g.addColorStop(1, 'rgba(8,8,10,0.12)'); c.fillStyle = g; c.fillRect(0, 1236, W, 684); }
function topBand(c) { const g = c.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, 'rgba(8,8,10,0.75)'); g.addColorStop(0.7, 'rgba(8,8,10,0.4)'); g.addColorStop(1, 'rgba(8,8,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 290); }

// =====================================================================================================
// 장면
// =====================================================================================================
/** 첫 2초: 2 m 파면 → 공진 → 메아리. 되감기는 같은 사건을 거꾸로(효과 시각 te). */
function hookTime(R, t) {
  const H = R.hook;
  if (t < H.rw0) return t;
  if (t < H.rw1) return H.rw0 * (1 - easeInOut((t - H.rw0) / (H.rw1 - H.rw0)));
  return -1;
}
const meterL = (t, back) => (t >= back ? M.ECHO_L : null);

export const scenes = {
  hook(stage, t, p, ctx) {
    const R = runs(ctx.tl), H = R.hook, te = hookTime(R, t), sa = fadeIn(t, H.rw1, 0.4);
    if (te >= 0) world(stage, te, {long: {tx: 0}, cur: {cur: M.PAT_L.cur, a: curOn(te, H.touch)}, echo: {thit: H.hit}, lam: M.LAM_L});
    else world(stage, t, {short: {t0: H.rw1, a: sa}, lam: M.LAM_S});
    const ma = te >= 0 ? fadeIn(te, H.back, 0.15) : 1, val = te >= 0 ? M.ECHO_L : M.ECHO_S;
    if (t >= R.morph[1] - 0.2) gauge(stage, [['레이더 쪽 메아리 · 1 m 막대 모형', fmtS(val), PAL.coolHi]], ma * fadeIn(t, R.morph[1] - 0.2, 0.4));
    else if (ma > 0) withAlpha(stage.ctx, ma, () => uText(stage, `메아리 ${fmtS(val)}`, M.EDGE_X + 10, 560, {role: 'display', size: 38, weight: 700, color: PAL.coolHi, align: 'left', ...so}));
    foot(stage, MODELK, fadeIn(t, R.morph[1], 0.4));
  },

  origin(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx, tl = ctx.tl;
    const a1 = fadeOut(t, R.year - 0.4, 0.35), a2 = win(t, R.year - 0.1, tl.at('s04') - 0.3), a3 = fadeIn(t, tl.at('s04') - 0.1, 0.4);
    if (a1 > 0) {   // 초기 레이더: 10 m 파면(같은 자)
      bands(stage, t, R.o10, 10, a1);
      plane(stage, a1); radarIcon(stage, a1, '초기 레이더(탑)');
      ruler(stage, 10, a1);
      foot(stage, '1930년대 레이더망의 예(파장 10~15 m)', a1);
    }
    if (a2 > 0) {   // 모서리 확대: 평면파가 쐐기의 끝을 지나면 끝에서 고리가 퍼짐(모서리파)
      const tip = [600, 700], Lw = 70, v = 260, xf = 120 + v * (t - R.wedge0);
      withAlpha(c, a2, () => {
        poly(c, [tip, [960, 560], [960, 840]], PAL.body); poly(c, [tip, [960, 560], [960, 600]], PAL.bodyHi);
        uText(stage, '1962', 540, 380, {role: 'display', size: 96, weight: 700, color: PAL.ink, align: 'center', ...so});
        note(stage, '소련의 물리학자 우핌체프 · 모서리파 계산', 540, 450, {size: 26, color: PAL.ink});
      });
      lit(stage, cc => withAlpha(cc, a2, () => {
        for (let x = xf; x > 120 - Lw; x -= Lw) { if (x < 120) continue; const xe = Math.min(x, 1000); const top = x > tip[0] ? 520 : 520; if (x < tip[0]) line(cc, [[x, 520], [x, 880]], rgba(PAL.warm, 0.75), 3); else { line(cc, [[x, 520], [x, lerp(700, 560, (x - tip[0]) / 360) - 4]], rgba(PAL.warm, 0.75), 3); line(cc, [[x, lerp(700, 840, (x - tip[0]) / 360) + 4], [x, 880]], rgba(PAL.warm, 0.75), 3); } }
        const rr = xf - tip[0];
        for (let r = rr; r > 0; r -= Lw) if (r < 420) ring(cc, tip[0], tip[1], r, rgba(PAL.cool, 0.7 * (1 - r / 420)), 2.5, Math.PI * 0.55, Math.PI * 1.45);
      }), {gain: 0.45});
      foot(stage, '1962년 책, 1971년 영어 번역', fadeIn(t, tl.at('s04') - 1.2, 0.4) * a2);
    }
    if (a3 > 0) {   // 면마다: 모형기의 윗면 모서리를 차례로 긋고, 수평으로 온 전파가 그 면에서 튕겨 나갈 방향(계산)을 짧은 선으로
      plane(stage, a3);
      const segs = M.PLANE.body.slice(0, 8).map(wpt), n = segs.length - 1, q = clamp((t - R.facet0) / (R.facet1 - R.facet0));
      for (let i = 0; i < n; i++) {
        const qi = clamp(q * n - i); if (qi <= 0) continue;
        const A = segs[i], B = segs[i + 1], d = [B[0] - A[0], B[1] - A[1]], len = Math.hypot(...d), u = [d[0] / len, d[1] / len];
        const k = 2 * u[0], r = [k * u[0] - 1, k * u[1]], mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        withAlpha(c, a3, () => line(c, [A, [lerp(A[0], B[0], qi), lerp(A[1], B[1], qi)]], PAL.ink, 3));
        lit(stage, cc => withAlpha(cc, a3 * qi, () => { line(cc, [[mid[0] - 120, mid[1]], mid], rgba(PAL.warm, 0.6), 2); line(cc, [mid, [mid[0] + r[0] * 90, mid[1] + r[1] * 90]], rgba(PAL.warm, 0.9), 2.5); }), {gain: 0.4});
      }
      radarIcon(stage, a3);
      foot(stage, '1962년 책, 1971년 영어 번역', a3);
    }
  },

  essence(stage, t, p, ctx) {
    const R = runs(ctx.tl);
    let lam = M.LAM_S, ghost = null;
    if (t < R.sweep0) lam = M.LAM_S;
    else if (t < R.sweep1) lam = M.uToLam(lerp(M.lamToU(M.LAM_S), M.lamToU(20), easeInOut((t - R.sweep0) / (R.sweep1 - R.sweep0))));
    else if (t < R.back1) lam = M.uToLam(lerp(M.lamToU(20), M.lamToU(M.LAM_S), easeInOut((t - R.sweep1) / (R.back1 - R.sweep1))));
    else if (t < R.toL0) lam = M.LAM_S;
    else { lam = M.uToLam(lerp(M.lamToU(M.LAM_S), M.lamToU(M.LAM_L), easeInOut((t - R.toL0) / (R.toL1 - R.toL0)))); ghost = {pat: M.PAT_S, a: fadeIn(t, R.toL0, 0.4)}; }
    const exact = Math.abs(lam - M.LAM_S) < 1e-6 ? M.PAT_S : Math.abs(lam - M.LAM_L) < 1e-6 ? M.PAT_L : M.patternAt(lam);
    zoomRod(stage, t, {pat: exact, ghost});
    zoomRuler(stage, lam);
    curvePanel(stage, lam, {regions: fadeIn(t, R.sweep1 - 0.5, 0.5), ghost: ghost ? M.LAM_S : null});
    // 거울: 3 cm 무늬의 가장 큰 꽃잎 방향(레이더 반대 반구) 표시
    const ma = win(t, R.mirror - 0.3, R.toL0, 0.3);
    if (ma > 0) { const d = [Math.cos(M.MIRROR), Math.sin(M.MIRROR)]; note(stage, '거울처럼 튕겨 나가는 쪽', M.ZC[0] + d[0] * 230, M.ZC[1] + d[1] * 230 - 20, {size: 24, color: PAL.coolHi, alpha: ma}); }
    gauge(stage, [['레이더 쪽 메아리 · 1 m 막대 모형', fmtS(M.echoAtLam(lam)), PAL.coolHi]], fadeIn(t, ctx.scene.start + 0.2, 0.4));
  },

  short(stage, t, p, ctx) {
    const R = runs(ctx.tl), tl = ctx.tl, aW = fadeOut(t, R.tilt0 - 0.5, 0.35), aZ = win(t, R.tilt0 - 0.4, tl.at('s10') - 0.3), aC = fadeIn(t, tl.at('s10') - 0.2, 0.4);
    if (aW > 0) { world(stage, t, {short: {t0: R.rays0}, lam: M.LAM_S, a: aW, tag: '꼬리날개 앞전 = 부품'}); foot(stage, '흔한 예 · X 띠 약 3 cm', aW); gauge(stage, [['레이더 쪽 메아리 · 1 m 막대 모형', fmtS(M.ECHO_S), PAL.coolHi]], aW); }
    if (aZ > 0) {
      const deg = 30 * easeInOut((t - R.tilt0) / (R.tilt1 - R.tilt0));
      const pat = M.PAT_TILT[Math.round(deg)], ghost = t > R.tilt0 + 0.3 ? {pat: M.PAT_TILT[0], a: fadeIn(t, R.tilt0 + 0.3, 0.4)} : null;
      zoomRod(stage, t, {pat, deg, a: aZ, ghost});
      zoomRuler(stage, M.LAM_S, aZ);
      withAlpha(stage.ctx, aZ, () => note(stage, `기울기 ${fmt(deg)}°`, M.ZC[0], 1010, {size: 30, color: PAL.ink}));
      gauge(stage, [['기울기 0° 일 때', fmtS(M.echoTiltS(0)), PAL.muted], ['지금 · 레이더 쪽 메아리', fmtS(M.echoTiltS(deg)), PAL.coolHi]], aZ);
      foot(stage, '1 m 막대 모형 · 메아리는 그 기울기 ±5° 평균', aZ, 1090);
    }
    if (aC > 0) { coat(stage, t, R.coat0, M.LAM_S, aC); foot(stage, COAT_NOTE, aC); }
  },

  long(stage, t, p, ctx) {
    const R = runs(ctx.tl), tl = ctx.tl, c = stage.ctx;
    const s13 = tl.at('s13'), s14 = tl.at('s14'), s15 = tl.at('s15'), s16 = tl.at('s16');
    const aW1 = fadeOut(t, s13 - 0.4, 0.35), aZ = win(t, s13 - 0.2, s14 - 0.5), aW2 = win(t, s14 - 0.4, s15 - 0.4), aC = win(t, s15 - 0.3, s16 - 0.4), aV = fadeIn(t, s16 - 0.3, 0.4);
    if (aW1 > 0) {   // s12: 파장 다이얼 3 cm → 2 m, 2 m 파면
      const lam = t < R.dialL0 ? M.LAM_S : M.uToLam(lerp(M.lamToU(M.LAM_S), M.lamToU(M.LAM_L), easeInOut((t - R.dialL0) / (R.dialL1 - R.dialL0))));
      world(stage, t, {long: {tx: R.ltx}, short: {t0: ctx.scene.start - 2, a: 1 - fadeIn(t, R.dialL0, 0.5)}, cur: {cur: M.PAT_L.cur, a: curOn(t, R.ltouch)}, lam, a: aW1, tag: '꼬리날개 앞전 = 부품'});
      foot(stage, `${ROD_NOTE} · 1 m 막대 = 반 파장`, aW1);
    }
    if (aZ > 0) {   // s13: 막대 확대 — 공진 전류(계산한 |I|)와 도넛 무늬, 3 cm 잔상
      zoomRod(stage, t, {pat: M.PAT_L, a: aZ, ghost: {pat: M.PAT_S, a: 1}, cur: {cur: M.PAT_L.cur, a: fadeIn(t, R.res, 0.5)}});
      zoomRuler(stage, M.LAM_L, aZ);
      withAlpha(c, aZ, () => note(stage, '전류의 크기(계산) · 가운데가 가장 큼', M.ZC[0] + 150, M.ZC[1] - 150, {size: 22, color: PAL.coolHi, align: 'left'}));
      foot(stage, '설명용 합성음 · 전파는 소리가 없음', aZ, 1080);
      foot(stage, ROD_NOTE, aZ);
    }
    if (aW2 > 0) {   // s14: 무대 — 메아리 고리가 레이더 쪽에 닿음, 계기 3 cm 잔상 → 2 m
      world(stage, t, {long: {tx: R.l2tx}, cur: {cur: M.PAT_L.cur, a: curOn(t, finTouchOf(R.l2tx))}, echo: {thit: R.l2hit}, lam: M.LAM_L, a: aW2});
      const v = t >= R.l2back ? M.ECHO_L : M.ECHO_S;
      gauge(stage, [[`${fmtLam(M.LAM_S)} 일 때`, fmtS(M.ECHO_S), PAL.muted], [`${fmtLam(M.LAM_L)} · 레이더 쪽 메아리`, fmtS(v), PAL.coolHi]], aW2);
      withAlpha(c, aW2 * fadeIn(t, R.l2back, 0.3), () => uText(stage, `약 ${fmt(Math.round(M.RATIO_LS / 100) * 100)}배`, 790, 440, {role: 'display', size: 40, weight: 700, color: PAL.coolHi, align: 'center', ...so}));
      foot(stage, ROD_NOTE, aW2, 1060);
    }
    if (aC > 0) { coat(stage, t, R.coatL, M.LAM_L, aC); foot(stage, COAT_NOTE, aC); }
    if (aV > 0) {   // s16·s17: 곡선 — 2 m → 20 m → 다시 2 m(VHF 띠)
      let lam = M.LAM_L;
      if (t >= R.to20a && t < R.back2a) lam = M.uToLam(lerp(M.lamToU(M.LAM_L), M.lamToU(20), easeInOut((t - R.to20a) / (R.to20b - R.to20a))));
      else if (t >= R.back2a) lam = M.uToLam(lerp(M.lamToU(20), M.lamToU(M.LAM_L), easeInOut((t - R.back2a) / (R.back2b - R.back2a))));
      const pat = Math.abs(lam - M.LAM_L) < 1e-6 ? M.PAT_L : Math.abs(lam - 20) < 1e-6 ? M.PAT_20 : M.patternAt(lam);
      zoomRod(stage, t, {pat, a: aV, ghost: {pat: M.PAT_L, a: fadeIn(t, R.to20a, 0.4) * (1 - fadeIn(t, R.back2a, 0.4))}});
      zoomRuler(stage, lam, aV);
      curvePanel(stage, lam, {a: aV, name: '이 막대의 메아리', regions: 1, vhf: fadeIn(t, R.vhf, 0.5)});
      gauge(stage, [['이 막대의 메아리', fmtS(M.echoAtLam(lam)), PAL.coolHi]], aV);
      const fq = fadeIn(t, R.to20a, 0.4) * (1 - fadeIn(t, R.vhf - 0.3, 0.3));
      foot(stage, '더 긴 파장에서는 기체 전체가 공진할 수 있음 · 이 편은 부품 하나만', fq * aV);
      foot(stage, '저주파 = 레이더 가운데 낮은 주파수(미터 파장, VHF)', fadeIn(t, R.vhf - 0.3, 0.3) * aV);
    }
  },

  beam(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx, tl = ctx.tl;
    beamGround(stage, 1, '안테나 폭 5 m');
    dotPlane(stage, 1);
    // 3 cm 빔(같은 5 m 안테나) — 계속 남김
    fan(stage, M.BW_S / 2, PAL.warm, fadeIn(t, R.beam0, 0.4) * (t > R.beamL ? 0.55 : 1));
    // 2 m 빔: 같은 안테나 → s19 에서 안테나가 커지며 좁아짐 → s20 에서 다시 5 m
    let D = M.ANT_D;
    if (t >= R.grow0 && t < R.shrink0) D = M.antAt(easeInOut((t - R.grow0) / (R.grow1 - R.grow0)));
    else if (t >= R.shrink0) D = M.antAt(1 - easeInOut((t - R.shrink0) / (R.shrink1 - R.shrink0)));
    const bw = D === M.ANT_D ? M.BW_L : hp(D);
    fan(stage, bw / 2, PAL.warm, fadeIn(t, R.beamL, 0.4));
    gauge(stage, [[`${fmtLam(M.LAM_S)} 빔 폭`, `${fmt(M.BW_S * 180 / Math.PI, 2)}°`, PAL.warmHi], [`${fmtLam(M.LAM_L)} 빔 폭`, t < R.beamL ? '—' : `${fmt(bw * 180 / Math.PI, bw < 0.1 ? 2 : 1)}°`, PAL.warmHi]], fadeIn(t, ctx.scene.start + 0.2, 0.4));
    // 안테나 자(같은 자: 1 m = 2.4 px)
    const ga = win(t, R.grow0 - 0.4, R.shrink1 + 0.6);
    if (ga > 0) withAlpha(c, ga, () => {
      const x = 120, y = 500;
      rect(c, x, y, M.ANT_D * M.ANT_PXM, 14, 2, PAL.muted); note(stage, '5 m', x + 30, y - 20, {size: 22, align: 'left'});
      rect(c, x, y + 40, D * M.ANT_PXM, 14, 2, PAL.metalHi); note(stage, `${fmt(D)} m`, x + D * M.ANT_PXM + 14, y + 47, {size: 24, color: PAL.ink, align: 'left'});
      note(stage, '안테나 폭 · 1 m = 2.4 px', 940, y - 20, {size: 20, align: 'right'});
      uText(stage, `${fmtLam(M.LAM_L)} ÷ ${fmtLam(M.LAM_S)} ≈ ${fmt(M.ANT_X)}`, 600, 610, {role: 'display', size: 50, weight: 700, color: PAL.ink, align: 'center', ...so, alpha: fadeIn(t, tl.wordStart('s19', '육십칠배') - 0.3, 0.3)});
    });
    // 어디인지: 모형기 거리에서 빔의 폭(같은 각) — '이 안 어딘가'
    const wa = fadeIn(t, R.where, 0.4);
    if (wa > 0) {
      const [x, y] = M.BR;
      lit(stage, cc => withAlpha(cc, wa, () => ring(cc, x, y, M.BDIST, rgba(PAL.cool, 0.9), 5, -M.BA - M.BW_L / 2, -M.BA + M.BW_L / 2)), {gain: 0.5});
      note(stage, '이 폭 안 어딘가', M.BDOT[0] - 60, M.BDOT[1] - 110, {size: 26, color: PAL.coolHi, alpha: wa});
    }
    foot(stage, '모형 · 폭 5 m 균일 개구, 빔 폭 ∝ 파장 ÷ 안테나 폭', 1);
  },

  track(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx;
    beamGround(stage, 1, '찾는 레이더 · 2 m');
    dotPlane(stage, 1, win(t, R.found, R.found + 1.2, 0.2));
    // 찾는 레이더: 2 m 빔(20.4°)이 돈다 — 가운데 각 = scanFrom − scanW·(t − scan0)
    const ang = Math.max(M.BA - 0.6, R.scanFrom - R.scanW * Math.max(0, t - R.scan0));
    fan(stage, M.BW_L / 2, PAL.warm, fadeIn(t, R.scan0, 0.3) * fadeOut(t, R.fine0 + 0.5, 0.5), 1250, ang);
    // 지나간 뒤: 모형기 거리에서 '이 안 어딘가'(빔 폭)
    const fa = fadeIn(t, R.found, 0.3);
    if (fa > 0) { const [x, y] = M.BR; lit(stage, cc => withAlpha(cc, fa, () => ring(cc, x, y, M.BDIST, rgba(PAL.cool, 0.85), 5, -M.BA - M.BW_L / 2, -M.BA + M.BW_L / 2)), {gain: 0.5}); }
    // 정밀 레이더(오른쪽 아래): 3 cm 좁은 빔이 그 폭 안을 훑어 모형기를 짚음
    const fineA = fadeIn(t, R.fine0 - 0.4, 0.4);
    if (fineA > 0) {
      const P2 = [800, 1120];
      const arcHalf = Math.atan2(M.BDIST * Math.tan(M.BW_L / 2), Math.hypot(M.BDOT[0] - P2[0], M.BDOT[1] - P2[1]));
      const q = clamp((t - R.fine0) / (R.fine1 - R.fine0));
      withAlpha(c, fineA, () => { rect(c, P2[0] - 30, P2[1] - 6, 60, 26, 4, PAL.tower); rect(c, P2[0] - 26, P2[1] - 14, 52, 10, 3, PAL.metal); note(stage, '정밀 레이더 · 3 cm', P2[0] - 20, P2[1] + 58, {size: 24}); });
      const phi = Math.atan2(M.BDOT[1] - P2[1], M.BDOT[0] - P2[0]) + arcHalf * (1 - easeInOut(q)) * Math.cos(q * Math.PI * 2.5), Lb = 1000;
      lit(stage, cc => withAlpha(cc, fineA, () => { cc.save(); cc.beginPath(); cc.rect(0, 450, 960, 780); cc.clip(); const E = [P2[0] + Lb * Math.cos(phi), P2[1] + Lb * Math.sin(phi)]; line(cc, [P2, E], rgba(PAL.warm, 0.9), 2.5); line(cc, [P2, E], rgba(CORE(PAL.warm), 0.8), 1); cc.restore(); }), {gain: 0.5});
    }
    gauge(stage, [['찾는 레이더(2 m) 메아리', fmtS(M.ECHO_L), PAL.coolHi], ['정밀 레이더(3 cm) 메아리', fmtS(M.ECHO_S), PAL.coolHi]], fadeIn(t, R.found, 0.4));
    foot(stage, '메아리 값은 1 m 막대 모형의 계산값', fadeIn(t, R.found, 0.4));
  },

  close(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx, last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
    world(stage, t, {long: {tx: R.ctx}, cur: {cur: M.PAT_L.cur, a: curOn(t, finTouchOf(R.ctx))}, echo: {thit: R.chit}, lam: M.LAM_L});
    const ea = fadeIn(t, last.start - 0.3, 0.6);
    if (ea > 0) {
      unlitRect(stage, 0, 200, W, 260, 1);
      withAlpha(c, ea, () => {
        const g = c.createLinearGradient(0, 200, 0, 460); g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.15, 'rgba(9,9,11,0.82)'); g.addColorStop(0.85, 'rgba(9,9,11,0.82)'); g.addColorStop(1, 'rgba(9,9,11,0)');
        c.fillStyle = g; c.fillRect(0, 200, W, 260);
        stage.text('스텔스는 짧은 파장에 맞춘 모양', 540, 262, {role: 'display', weight: 700, size: 44, color: PAL.ink, align: 'center', maxWidth: 1000, ...so});
        stage.text('파장이 부품만큼 길어지면 모양으로는 숨기 어렵다', 540, 326, {role: 'display', weight: 700, size: 38, color: PAL.warmHi, align: 'center', maxWidth: 1000, ...so});
        stage.text('다음 원리도 이어서 — 과학쑛츠', 540, 400, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: fadeIn(t, last.start, 0.5)});
      });
    } else {
      gauge(stage, [['레이더 쪽 메아리 · 1 m 막대 모형', t >= R.cback ? fmtS(M.ECHO_L) : '—', PAL.coolHi]], fadeIn(t, ctx.scene.start + 0.3, 0.4));
    }
  },
};
const finTouchOf = tx => M.finTouch(tx);
const HP_CACHE = new Map();
function hp(D) { const k = Math.round(D * 100); if (!HP_CACHE.has(k)) HP_CACHE.set(k, hpbwL(k / 100)); return HP_CACHE.get(k); }
const hpbwL = D => hpbwP(D, M.LAM_L);

export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, R = runs(ctx.tl), MO = R.morph, last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
  if (id === 'hook' && t < MO[1]) { captionBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); posterTitle(stage, easeInOut((t - MO[0]) / (MO[1] - MO[0]))); hookKicker(stage, t, ctx); return; }
  captionBand(stage.ctx); topBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); unlitRect(stage, 0, 0, W, 112, 1);
  if (id === 'close' && t > last.start - 0.6) { progressBar(stage, t, ctx.tl.duration); return; }
  const L = titleList(id, ctx), a = (id === 'hook' ? 1 : smooth(ctx.scene.p / 0.04)) * fadeOut(t, ctx.scene.end - 0.3, 0.28);
  if (id === 'hook') { headList(stage, t, L, 1); withAlpha(stage.ctx, fadeIn(t, MO[1], 0.4), () => progressBar(stage, t, ctx.tl.duration)); return; }
  headList(stage, t, L, a);
  progressBar(stage, t, ctx.tl.duration);
}
function hookKicker(stage, t, ctx) {
  const L = titleList('hook', ctx);
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const s = L[k][1];
  if (s) { unlitRect(stage, 0, 40, W, 60, 1); stage.text(s, 540, 66, {role: 'display', weight: 500, size: 26, color: PAL.warmHi, align: 'center', ...so}); }
}
