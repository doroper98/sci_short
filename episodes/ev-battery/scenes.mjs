// 39 전기차 배터리 — 원통형 셀과 각형 셀
// Look grammar (2026-11-10): every moving thing is a link of one chain — the anode gives up an electron (oxidation) → the electron
// must go round the outer wire (electrolyte + separator pass ions only) and turns the motor → the lithium ion crosses the electrolyte
// and separator → both meet at the cathode (reduction). Charging pushes both back. The same layered strip is rolled into a can
// (cylindrical) or wound flat / stacked into a box (prismatic); cells are linked in series (+3.6 V each) → modules → pack → car floor.
// Comparison on one ruler: cell energy → cell count for the same 75 kWh → packing gap → heat path → wall pressure → links to check.
// Thermal runaway is a feedback loop drawn as a model curve without numbers.
// One clock: fills, flows, links, heat grains, laps and all sounds come from model.mjs (plan). Every count, ratio, size, distance and
// voltage on screen is computed in model.mjs — nothing is placed by hand.
// Warm = lithium ions and heat (inside). Cool = electrons and cooling (outside path). Matte: electrodes, separator, cans, boxes, trays, car.
// lit(): moving electrons and ions, oxidation/reduction flashes, heat grains, feedback heat — energy/charge only.
import {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, ring, rect, withAlpha, lit, ensureGain, progressBar, poly, arrow} from '../../pipeline/render/index.mjs';
import * as M from './model.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
export const events = [];
export const captionLayout = {};

const W = 1080, TAU = Math.PI * 2;
const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40',
  warm: '#FF8A2A', warmHi: '#F5A866', cool: '#5BA8F0', coolHi: '#A9D2FA',
  graphite: '#34343A', graphiteHi: '#45454C', oxide: '#3F4C5C', oxideHi: '#52627A',
  sep: '#B9B6AE', elec: '#2A3A44', cu: '#A9714A', al: '#9EA3A8',
  can: '#9C8A78', canLo: '#6E6052', canHi: '#B8A794', box: '#6F8096', boxLo: '#4E5B6C', boxHi: '#8C9CB0',
  tray: '#1A1A1E', trayEdge: '#4A4A52', liStore: '#B0702F', slot: '#7C8899', metal: '#8A8F96', car: '#3A3B42', carHi: '#4A4B53',
  pouch: '#8E959C', frame: '#5C5E66',
};
const CORE = c => mix(c, '#FFFFFF', 0.5);
const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
const fmt = (x, n = 0) => x.toLocaleString('en-US', {minimumFractionDigits: n, maximumFractionDigits: n});
const MODEL_KICK = `같은 ${fmt(M.PACK_WH / 1000)} kWh 팩 · 모형 값`;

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
const label = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so, ...o});
const note = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so, ...o});
function foot(stage, s, a = 1, y = 418) { if (a > 0 && s) withAlpha(stage.ctx, a, () => uText(stage, s, 540, y, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...so, maxWidth: 1000})); }
/** 계기(머리글 아래 한 줄): items = [[이름, 값, 색]] */
function gauge(stage, items, a = 1, y = 362) {
  if (a <= 0) return; const c = stage.ctx, n = items.length;
  withAlpha(c, a, () => items.forEach((it, i) => {
    const x = n === 1 ? 540 : n === 2 ? (i ? 790 : 290) : 200 + i * 340;
    note(stage, it[0], x, y - 26, {size: 24});
    uText(stage, it[1], x, y + 16, {role: 'display', size: 42, weight: 700, color: it[2] || PAL.ink, align: 'center', ...so});
  }));
}
/** 빛나는 점(이온·전자): 색 + 밝은 심 */
function dotLit(stage, x, y, r, col, a = 1) { lit(stage, c => withAlpha(c, a, () => { circle(c, x, y, r, col); circle(c, x, y, r * 0.5, CORE(col)); })); }

// =====================================================================================================
// 팩 틀 두 개(위에서 본 모습, 같은 자 — model.mjs 의 자리 그대로)
// =====================================================================================================
function trayFloor(c, x, y, w, h, a = 1) { withAlpha(c, a, () => { rect(c, x - 6, y - 6, w + 12, h + 12, 6, PAL.tray, PAL.trayEdge, 3); }); }
function trays(stage, nCyl, nPri, o = {}) {
  const c = stage.ctx, T = M.TRAYS, s = T.s, a = o.a ?? 1;
  if (a <= 0) return;
  trayFloor(c, T.cyl.x, T.cyl.y, M.CYL_TRAY.w * s, M.CYL_TRAY.h * s, a);
  trayFloor(c, T.pri.x, T.pri.y, M.PRI_TRAY.w * s, M.PRI_TRAY.h * s, a);
  withAlpha(c, a, () => {
    const r = M.CYL.d / 2 * s * 0.96;
    c.beginPath(); for (let i = 0; i < nCyl; i++) { const [x, y] = M.cylPos(i); const X = T.cyl.x + x * s, Y = T.cyl.y + y * s; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); }
    c.fillStyle = PAL.can; c.fill();
    c.beginPath(); for (let i = 0; i < nCyl; i++) { const [x, y] = M.cylPos(i); const X = T.cyl.x + x * s - r * 0.2, Y = T.cyl.y + y * s - r * 0.2; c.moveTo(X + r * 0.42, Y); c.arc(X, Y, r * 0.42, 0, TAU); }
    c.fillStyle = PAL.canHi; c.fill();
    for (let i = 0; i < nPri; i++) {
      const [x, y] = M.priPos(i), X = T.pri.x + x * s, Y = T.pri.y + y * s, w = M.PRI.t * s, h = M.PRI.w * s;
      rect(c, X + 0.8, Y + 0.8, w - 1.6, h - 1.6, 2, PAL.box); rect(c, X + 0.8, Y + 0.8, w * 0.35, h - 1.6, 2, PAL.boxHi);
      circle(c, X + w / 2, Y + h * 0.2, 2.6, PAL.boxLo); circle(c, X + w / 2, Y + h * 0.8, 2.6, PAL.boxLo);
    }
    if (o.links) {   // 이을 곳(+ 극, − 극) — 셀마다 둘, 찬 순서대로
      const nC = Math.min(nCyl, Math.ceil(o.links.cyl / 2)), nP = Math.min(nPri, Math.ceil(o.links.pri / 2));
      c.beginPath(); for (let i = 0; i < nC; i++) { const [x, y] = M.cylPos(i); const X = T.cyl.x + x * s, Y = T.cyl.y + y * s; c.moveTo(X + 1.6, Y); c.arc(X, Y, 1.6, 0, TAU); }
      c.fillStyle = PAL.ink; c.fill();
      for (let i = 0; i < nP; i++) { const [x, y] = M.priPos(i), X = T.pri.x + x * s, w = M.PRI.t * s, h = M.PRI.w * s, Y = T.pri.y + y * s; circle(c, X + w / 2, Y + h * 0.2, 3.4, PAL.ink); circle(c, X + w / 2, Y + h * 0.8, 3.4, PAL.ink); }
    }
  });
  const ga = o.gauge ?? 0;
  if (ga > 0) {
    const yl = Math.max(T.cyl.y + M.CYL_TRAY.h * s, T.pri.y + M.PRI_TRAY.h * s) + 58;
    withAlpha(c, ga, () => {
      note(stage, '원통형 셀', T.cyl.x + M.CYL_TRAY.w * s / 2, yl, {size: 26, color: PAL.ink});
      note(stage, '각형 셀', T.pri.x + M.PRI_TRAY.w * s / 2, yl, {size: 26, color: PAL.ink});
      const v = o.values || [`${fmt(nCyl)}개`, `${fmt(nPri)}개`];
      uText(stage, v[0], T.cyl.x + M.CYL_TRAY.w * s / 2, yl + 54, {role: 'display', size: 46, weight: 700, color: PAL.warmHi, align: 'center', ...so});
      uText(stage, v[1], T.pri.x + M.PRI_TRAY.w * s / 2, yl + 54, {role: 'display', size: 46, weight: 700, color: PAL.coolHi, align: 'center', ...so});
    });
  }
}

// =====================================================================================================
// 전지 속 단면(설명 모형): 음극 · 분리막 · 양극 · 전해질 · 도선과 모터(또는 충전기)
// =====================================================================================================
const D = M.CELLD;
/** 리튬의 자리: 음극에 남은 자리, 양극에 찬 자리(흐름 실행에서 계산) */
function occupancy(t, run, dir = 'dis', base = null) {
  const an = base ? base.an.slice() : Array(M.N_SITES).fill(true), ca = base ? base.ca.slice() : Array(M.N_SITES).fill(false);
  for (const f of run) {
    if (dir === 'dis') { if (t >= f.t) an[M.ORDER_AN[f.k]] = false; if (t >= f.arrive) ca[M.ORDER_CA[f.k]] = true; }
    else { if (t >= f.t) ca[M.ORDER_CA[f.k]] = false; if (t >= f.arrive) an[M.ORDER_AN[f.k]] = true; }
  }
  return {an, ca};
}
function cellBody(stage, t, o = {}) {
  const c = stage.ctx, top = D.top, h = D.bot - D.top, hi = o.hi || {};
  // 전해질(옅은 면) — 두 극 사이와 분리막 구멍
  rect(c, D.an[0], top, D.ca[1] - D.an[0], h, 0, rgba(PAL.elec, 0.55 + 0.3 * (hi.elec || 0)));
  // 집전체(구리 · 알루미늄 박)
  rect(c, D.cu[0], top, D.cu[1] - D.cu[0], h, 0, PAL.cu); rect(c, D.al[0], top, D.al[1] - D.al[0], h, 0, PAL.al);
  // 음극: 흑연 층(가로 판)
  rect(c, D.an[0], top, D.an[1] - D.an[0], h, 0, PAL.graphite);
  for (const y of M.LAYER_YS) rect(c, D.an[0] + 4, y - 5, D.an[1] - D.an[0] - 8, 10, 3, PAL.graphiteHi);
  // 양극: 금속 화합물 층
  rect(c, D.ca[0], top, D.ca[1] - D.ca[0], h, 0, PAL.oxide);
  for (const y of M.LAYER_YS) rect(c, D.ca[0] + 4, y - 5, D.ca[1] - D.ca[0] - 8, 10, 3, PAL.oxideHi);
  // 분리막: 작은 구멍이 난 얇은 판
  rect(c, D.sep[0], top, D.sep[1] - D.sep[0], h, 0, mix(PAL.sep, '#FFFFFF', 0.25 * (hi.sep || 0)));
  for (let y = top + 18; y < D.bot - 10; y += 30) rect(c, D.sep[0] + 9, y, D.sep[1] - D.sep[0] - 18, 12, 4, rgba(PAL.elec, 1));
  // 리튬 자리
  const occ = o.occ || {an: Array(M.N_SITES).fill(true), ca: Array(M.N_SITES).fill(false)};
  M.ANODE_SITES.forEach(([x, y], i) => { if (occ.an[i]) { circle(c, x, y, 11, PAL.liStore); circle(c, x - 3, y - 3, 4, mix(PAL.liStore, '#FFFFFF', 0.3)); } });
  M.CATH_SITES.forEach(([x, y], i) => { if (occ.ca[i]) { circle(c, x, y, 11, PAL.liStore); circle(c, x - 3, y - 3, 4, mix(PAL.liStore, '#FFFFFF', 0.3)); } else ring(c, x, y, 10, rgba(PAL.slot, 0.9), 2.5); });
  // 도선
  const C0 = D.cu[0] + 6, A1 = D.al[1] - 6, wireCol = mix(PAL.metal, PAL.cool, 0.15 + 0.4 * (hi.wire || 0));
  line(c, [[C0, top], [C0, D.wireY], [A1, D.wireY], [A1, top]], wireCol, 6);
}
function motor(stage, angle, o = {}) {
  const c = stage.ctx, [x, y] = D.motor, r = D.motorR;
  circle(c, x, y, r + 6, '#2B2C31'); ring(c, x, y, r + 6, PAL.metal, 3);
  if (o.charger) { rect(c, x - 70, y - 34, 140, 68, 10, '#2B2C31', PAL.metal, 3); return; }
  for (let k = 0; k < 3; k++) { const a = angle + k * TAU / 3; poly(c, [[x, y], [x + r * Math.cos(a - 0.35), y + r * Math.sin(a - 0.35)], [x + r * Math.cos(a + 0.35), y + r * Math.sin(a + 0.35)]], PAL.muted); }
  circle(c, x, y, 7, PAL.ink);
}
/** 흐름의 알갱이(이온 · 전자) — 한 실행의 지금 상태 */
function flowParticles(stage, t, run, dir = 'dis', a = 1) {
  for (const f of run) {
    const q = (t - f.t) / M.FLY; if (q < 0 || q > 1) continue;
    const qq = dir === 'dis' ? q : 1 - q, p = f.ion ? f : M.pathsDischarge(f.k);
    const [ix, iy] = M.along(p.ion, qq), [ex, ey] = M.along(p.el, qq);
    dotLit(stage, ix, iy, 10, PAL.warm, a); dotLit(stage, ex, ey, 6.5, PAL.cool, a);
  }
  // 나가는 순간(산화)과 닿는 순간(환원)의 작은 고리
  lit(stage, c => withAlpha(c, a, () => { for (const f of run) {
    const p = f.ion ? f : M.pathsDischarge(f.k), s = dir === 'dis' ? [p.A, p.C] : [p.C, p.A];
    const u0 = (t - f.t) / 0.35, u1 = (t - f.arrive) / 0.35;
    if (u0 >= 0 && u0 < 1) ring(c, s[0][0], s[0][1], 12 + 16 * u0, rgba(PAL.warmHi, 0.8 * (1 - u0)), 2.5);
    if (u1 >= 0 && u1 < 1) ring(c, s[1][0], s[1][1], 12 + 16 * u1, rgba(PAL.coolHi, 0.8 * (1 - u1)), 2.5);
  } }));
}
const passed = (t, run, key) => run.filter(f => t >= f[key]).length;
function cellNames(stage, a = 1, o = {}) {
  if (a <= 0) return;
  withAlpha(stage.ctx, a, () => {
    note(stage, '음극 · 흑연', (D.an[0] + D.an[1]) / 2, D.bot + 40, {size: 28, color: PAL.ink, weight: 700});
    note(stage, '분리막', 540, D.bot + 40, {size: 26, color: PAL.ink});
    note(stage, '양극 · 금속 화합물', (D.ca[0] + D.ca[1]) / 2, D.bot + 40, {size: 28, color: PAL.ink, weight: 700});
    note(stage, '전해질', (D.an[1] + D.sep[0]) / 2, D.top + 26, {size: 24, color: PAL.ink});
    note(stage, '전해질', (D.sep[1] + D.ca[0]) / 2, D.top + 26, {size: 24, color: PAL.ink});
    if (o.ox) note(stage, '산화 — 전자를 내놓음', (D.an[0] + D.an[1]) / 2, D.bot + 82, {size: 25, color: PAL.warmHi, alpha: o.ox});
    if (o.red) note(stage, '환원 — 전자를 받음', (D.ca[0] + D.ca[1]) / 2, D.bot + 82, {size: 25, color: PAL.coolHi, alpha: o.red});
  });
}
function motorAngle(t, runs) { let n = 0; for (const r of runs) for (const f of r) n += smooth((t - f.motor) / 0.25); return n * TAU / 9; }

// =====================================================================================================
// 띠 감기(전극 단면)
// =====================================================================================================
const LAYER_COLS = [PAL.oxideHi, PAL.sep, PAL.graphiteHi, PAL.sep];   // 양극 · 분리막 · 음극 · 분리막
const PITCH = M.BAND * M.DRAW_EVERY;                                   // 그림의 한 바퀴 두께(mm)
/** 감긴 길이 L(mm, 그림 기준)에서의 각도: L(θ) = r0·θ + p·θ²/(4π) */
const thetaOf = L => { const a = PITCH / (4 * Math.PI), b = M.CORE_R; return (-b + Math.sqrt(b * b + 4 * a * L)) / (2 * a); };
const LEN_DRAW = M.BAND_LEN / M.DRAW_EVERY;
function spiral(stage, cx, cy, z, q, a = 1, tailLen = 0) {
  const c = stage.ctx, th1 = thetaOf(LEN_DRAW * q);
  withAlpha(c, a, () => {
    for (let j = 0; j < 4; j++) {
      const off = (j + 0.5) / 4 * PITCH, pts = [];
      for (let th = 0; th <= th1; th += 0.05) { const r = M.CORE_R + PITCH * th / TAU + off - PITCH / 2; pts.push([cx + r * z * Math.cos(th - th1), cy + r * z * Math.sin(th - th1)]); }
      if (tailLen > 0) { const r = M.CORE_R + PITCH * th1 / TAU + off - PITCH / 2, [x0, y0] = [cx + r * z, cy]; pts.push([x0, y0], [x0, y0 + tailLen]); }
      if (pts.length > 1) line(c, pts, LAYER_COLS[j], Math.max(1.4, PITCH / 4 * z * 0.85), {cap: 'butt'});
    }
  });
}
/** 납작하게 감기(경기장 모양): 바퀴 i 의 반높이 = 심 + i·두께. n 바퀴까지 */
function flatWind(stage, cx, cy, z, n, a = 1) {
  const c = stage.ctx, ls = (M.PRI.w - M.PRI.t) / 2 - 1;
  withAlpha(c, a, () => {
    for (let i = 0; i < n; i++) {
      const hh = 1.2 + (i + 0.5) * PITCH, col = LAYER_COLS[i % 2 ? 2 : 0];
      c.beginPath(); c.moveTo(cx - ls * z, cy - hh * z); c.lineTo(cx + ls * z, cy - hh * z); c.arc(cx + ls * z, cy, hh * z, -Math.PI / 2, Math.PI / 2); c.lineTo(cx - ls * z, cy + hh * z); c.arc(cx - ls * z, cy, hh * z, Math.PI / 2, Math.PI * 1.5);
      c.strokeStyle = col; c.lineWidth = Math.max(1.2, PITCH * z * 0.45); c.stroke();
    }
  });
}
const FLAT_TURNS = Math.floor((M.PRI.t / 2 - 0.3 - 1.2) / PITCH);

// =====================================================================================================
// 셀 겉모습(같은 자): 원통(옆), 각형(앞 + 비스듬한 두께)
// =====================================================================================================
function cylSide(c, x, yb, z, a = 1) {   // x = 가운데, yb = 바닥
  const w = M.CYL.d * z, h = M.CYL.h * z, ry = w * 0.18;
  withAlpha(c, a, () => {
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, PAL.canLo); g.addColorStop(0.35, PAL.canHi); g.addColorStop(1, PAL.canLo);
    rect(c, x - w / 2, yb - h, w, h, 0, g); c.beginPath(); c.ellipse(x, yb, w / 2, ry, 0, 0, Math.PI); c.fillStyle = PAL.canLo; c.fill();
    c.beginPath(); c.ellipse(x, yb - h, w / 2, ry, 0, 0, TAU); c.fillStyle = PAL.can; c.fill(); circle(c, x, yb - h - ry * 0.1, w * 0.16, PAL.canHi);
  });
}
function priBox(c, x, yb, z, a = 1) {    // x = 앞면 왼쪽, yb = 바닥
  const w = M.PRI.w * z, h = M.PRI.h * z, d = M.PRI.t * z * 0.5;
  withAlpha(c, a, () => {
    poly(c, [[x, yb - h], [x + d, yb - h - d], [x + w + d, yb - h - d], [x + w, yb - h]], PAL.boxHi);
    poly(c, [[x + w, yb], [x + w, yb - h], [x + w + d, yb - h - d], [x + w + d, yb - d]], PAL.boxLo);
    rect(c, x, yb - h, w, h, 0, PAL.box);
    rect(c, x + w * 0.2, yb - h - d * 0.5 - 8, 30, 10, 2, PAL.metal); rect(c, x + w * 0.75, yb - h - d * 0.5 - 8, 30, 10, 2, PAL.metal);
  });
}

// =====================================================================================================
// 포스터(0초 = 썸네일): 흰 물음 위, 주제어(전기차 배터리)가 가장 크게. 답은 쓰지 않는다.
// =====================================================================================================
const POSTER = {q: [`원통 ${fmt(Math.round(M.N_CYL / 1000))}천 개와 상자 ${fmt(Math.round(M.N_PRI / 10) * 10)}개,`, '무엇이 다를까?'], a: '전기차 배터리', qy: 140, ay: 352, QS: 62, AS: 124};
function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 90, yBot = POSTER.ay + POSTER.AS * 0.45 + 26;
  if (q < 1) unlitRect(stage, 0, 50, W, yBot - 50, 1);
  if (q < 1) withAlpha(c, 1 - q, () => {
    const g = c.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.2, 'rgba(9,9,11,0.55)'); g.addColorStop(0.85, 'rgba(9,9,11,0.55)'); g.addColorStop(1, 'rgba(9,9,11,0)');
    c.fillStyle = g; c.fillRect(0, yTop, W, yBot - yTop);
  });
  const sh = 'rgba(0,0,0,0.92)', s1 = lerp(POSTER.QS, 46, q), LH = POSTER.QS * 1.3 * (1 - smooth((q - 0.3) / 0.7));
  if (q <= 0.55) POSTER.q.forEach((s, i) => stage.text(s, 540, lerp(POSTER.qy + i * LH, 228, q), {role: 'display', weight: 700, size: s1, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22, maxWidth: 1000}));
  else withAlpha(c, 1 - smooth((q - 0.55) / 0.45), () => stage.text(POSTER.q.join(' '), 540, lerp(POSTER.qy, 228, q), {role: 'display', weight: 700, size: s1, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22, maxWidth: 1000}));
  const sa = lerp(POSTER.AS, 40, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, 300, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.01 * sa, maxWidth: 1020}));
}
const MORPH = tl => [tl.sentence('s01').end + 0.1, tl.sentence('s01').end + 0.9];

// =====================================================================================================
// 머리글
// =====================================================================================================
function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, 112, W, 160, 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, 146, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, 174], [575, 174]], PAL.warm, 3, {cap: 'butt'}); });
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
const FLOWK = '흐름의 방향 · 설명 모형 (크기 과장)';
function titleList(id, ctx) {
  const R = runs(ctx.tl), a = (s, o = -0.4) => ctx.tl.at(s) + o;
  switch (id) {
    case 'hook': return [[-Infinity, MODEL_KICK], [R.hook.rw0, '되감기'], [R.hook.rw1 + 0.2, MODEL_KICK], [MORPH(ctx.tl)[1], MODEL_KICK, '원통형 셀과 각형 셀']];
    case 'origin': return [[-Infinity, 'battery = 줄지어 선 대포', '배터리라는 이름'], [R.jar - 0.3, '프랭클린 · 라이덴병(전기를 모으는 유리 단지)', '줄지어 이은 전기 단지'], [R.cells, '리튬 이온 전지', '처음 팔린 해']];
    case 'essence': return [[-Infinity, FLOWK, '산화와 환원'], [a('s05'), FLOWK, '전해질과 분리막은 이온만 통과'], [a('s06'), FLOWK, '리튬 이온은 안쪽 길로'], [a('s07'), FLOWK, '전자는 바깥, 이온은 안쪽']];
    case 'cell': return [[-Infinity, FLOWK, '충전된 전지'], [R.dis0 - 0.5, FLOWK, '방전: 음극 → 양극'], [a('s10'), FLOWK, '충전: 바깥 전압이 거꾸로']];
    case 'wind': return [[-Infinity, '원통형 셀 단면 · 감긴 횟수 줄여 그림', '긴 띠를 둥글게 말아'], [R.zoomOut, '같은 자로 그린 두 셀 단면 · 감긴 횟수 줄여 그림', '납작하게 감거나, 잘라 쌓아']];
    case 'pack': return [[-Infinity, '직렬로 이으면 전압이 더해진다 · 모형', `셀 하나 ${fmt(M.CYL.V, 1)} V`], [R.module - 0.2, '셀 → 모듈 → 팩', '셀을 묶은 모듈'], [R.car - 0.2, '차를 위에서 본 모습 · 같은 자', '팩은 차 바닥에']];
    case 'compare': return [[-Infinity, '같은 자로 그린 두 셀 · 모형 값', '셀 하나에 담긴 에너지'], [a('s16'), MODEL_KICK, '같은 에너지를 채우는 셀 수'], [a('s17'), '위에서 본 셀 배열 · 같은 자', '공간 채움'],
      [a('s18'), '단면 · 같은 자 · 열의 길은 설명 모형', '열은 겉면으로만 나간다'], [R.plate - 0.3, '단면 · 같은 자 · 열의 길은 설명 모형', '각형은 평평한 면을 냉각판에'],
      [a('s20'), '위에서 본 단면 · 같은 자 · 부풂은 크게 그림', '안의 압력'], [a('s21'), MODEL_KICK, '셀마다의 에너지와 이을 곳'], [a('s22'), '셋째 모양', '파우치형']];
    case 'runaway': return [[-Infinity, '설명 모형 · 온도 숫자와 시간 눈금 없음', '열 폭주 = 되먹임'], [R.rw1 - 0.3, '설명 모형 · 온도 숫자와 시간 눈금 없음', '생기는 열보다 빨리 빼낸다']];
    case 'close': return [[-Infinity, '', '']];
  }
  return [[-Infinity, '', '']];
}
function captionBand(c) { const g = c.createLinearGradient(0, 1236, 0, 1920); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.45)'); g.addColorStop(0.4, 'rgba(8,8,10,0.35)'); g.addColorStop(0.65, 'rgba(8,8,10,0.12)'); g.addColorStop(1, 'rgba(8,8,10,0.12)'); c.fillStyle = g; c.fillRect(0, 1236, W, 684); }
function topBand(c) { const g = c.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, 'rgba(8,8,10,0.75)'); g.addColorStop(0.7, 'rgba(8,8,10,0.4)'); g.addColorStop(1, 'rgba(8,8,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 290); }

// =====================================================================================================
// 장면
// =====================================================================================================
function hookCounts(R, t) {
  const H = R.hook;
  if (t < H.rw0) return M.fillCounts(t, H.f0, H.f1);
  if (t < H.rw1) { const q = 1 - easeInOut((t - H.rw0) / (H.rw1 - H.rw0)); return M.fillCounts(H.f0 + q * (H.f1 - H.f0), H.f0, H.f1); }
  return {cyl: 0, pri: 0, q: 0};
}

export const scenes = {
  hook(stage, t, p, ctx) {
    const R = runs(ctx.tl), n = hookCounts(R, t);
    trays(stage, n.cyl, n.pri, {gauge: 1});
    const da = fadeIn(t, R.hook.f1, 0.2) * fadeOut(t, R.hook.rw0, 0.3);
    if (da > 0) lit(stage, c => withAlpha(c, da, () => { const T = M.TRAYS; for (const [x, y, w, h] of [[T.cyl.x, T.cyl.y, M.CYL_TRAY.w * T.s, M.CYL_TRAY.h * T.s], [T.pri.x, T.pri.y, M.PRI_TRAY.w * T.s, M.PRI_TRAY.h * T.s]]) rect(c, x - 6, y - 6, w + 12, h + 12, 6, null, rgba(PAL.warmHi, 0.8), 2.5); }), {gain: 0.4});
  },

  origin(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx, xs = [190, 330, 470, 610, 750, 890], yb = 860, SC = 1.3;
    c.save(); c.translate(540, yb); c.scale(SC, SC); c.translate(-540, -yb);   // 줄 전체를 1.3배로(가운데 기준)
    const ca = fadeIn(t, R.cannon, 0.5) * fadeOut(t, R.jar, 0.5), ja = fadeIn(t, R.jar + 0.2, 0.5) * fadeOut(t, R.cells, 0.6), ce = fadeIn(t, R.cells + 0.3, 0.6);
    line(c, [[90, yb + 2], [990, yb + 2]], PAL.border, 3);
    xs.forEach((x, i) => {
      if (ca > 0) withAlpha(c, ca, () => {   // 대포(무광): 포신 + 바퀴
        c.save(); c.translate(x, yb - 46); c.rotate(-0.42); rect(c, -14, -15, 92, 30, 12, '#56585F'); rect(c, -20, -18, 16, 36, 6, '#45474D'); c.restore();
        circle(c, x - 8, yb - 34, 34, '#3D3E44'); ring(c, x - 8, yb - 34, 34, '#5E6067', 4); circle(c, x - 8, yb - 34, 8, '#5E6067');
      });
      if (ja > 0) withAlpha(c, ja, () => {   // 라이덴병: 유리 단지, 아래 절반은 금속 박, 위로 막대와 공
        rect(c, x - 42, yb - 150, 84, 150, 14, rgba('#9FB4C4', 0.22), rgba('#C9D6DF', 0.6), 2.5);
        rect(c, x - 40, yb - 80, 80, 78, 10, PAL.metal);
        line(c, [[x, yb - 150], [x, yb - 196]], PAL.metal, 5); circle(c, x, yb - 204, 11, PAL.al);
      });
      if (ce > 0) cylSide(c, x, yb, 2.0, ce);
    });
    c.restore();
    note(stage, '포대 — 줄지어 선 대포', 540, yb + 80, {alpha: ca, size: 28, color: PAL.ink});
    note(stage, '라이덴병', 540, yb + 80, {alpha: ja, size: 30, color: PAL.ink, weight: 700});
    note(stage, '리튬 이온 전지(원통형 셀)', 540, yb + 80, {alpha: ce, size: 28, color: PAL.ink});
    // 이은 줄 — 공 위를 잇는 선이 왼쪽부터 그려지고, 이어진 단지마다 전기가 차오른다(빛)
    const wq = clamp((t - R.wire) / 0.9), wa = ja;
    c.save(); c.translate(540, yb); c.scale(SC, SC); c.translate(-540, -yb);
    if (wa > 0 && wq > 0) {
      const xe = lerp(xs[0], xs[5], wq);
      withAlpha(c, wa, () => line(c, [[xs[0], yb - 204], [xe, yb - 204]], PAL.metal, 4));
      const fq = clamp((t - R.charge) / 1.0);
      if (fq > 0) lit(stage, cc => withAlpha(cc, wa, () => xs.forEach((x, i) => { const u = clamp(fq * 6 - i); if (u <= 0) return; rect(cc, x - 36, yb - 76 + 70 * (1 - u), 72, 70 * u, 6, rgba(PAL.cool, 0.55)); rect(cc, x - 20, yb - 70 + 64 * (1 - u), 40, 64 * u, 4, rgba(CORE(PAL.cool), 0.5)); })), {gain: 0.6});
    }
    c.restore();
    const ya = fadeIn(t, R.year, 0.3);
    if (ya > 0) gauge(stage, [['', '1991년']], ya, 470);
  },

  essence(stage, t, p, ctx) {
    const R = runs(ctx.tl), tl = ctx.tl, run = R.flow;
    const hi = {sep: fadeIn(t, R.sepHi, 0.4) * fadeOut(t, R.wireHi + 1.5, 0.4), elec: fadeIn(t, R.sepHi, 0.4) * fadeOut(t, R.ionHi + 3, 0.4), wire: fadeIn(t, R.wireHi, 0.4) * fadeOut(t, R.ionHi, 0.4)};
    cellBody(stage, t, {occ: occupancy(t, run), hi});
    motor(stage, motorAngle(t, [run]));
    flowParticles(stage, t, run);
    cellNames(stage, fadeIn(t, ctx.scene.start, 0.4), {ox: fadeIn(t, R.ox, 0.4), red: fadeIn(t, R.red, 0.4)});
    gauge(stage, [['모터를 지난 전자', `${passed(t, run, 'motor')}개`, PAL.coolHi], ['분리막을 건넌 이온', `${passed(t, run, 'sep')}개`, PAL.warmHi]], fadeIn(t, ctx.scene.start + 0.3, 0.4));
    note(stage, '모터', D.motor[0], D.wireY + D.motorR + 34, {size: 24, color: PAL.ink, alpha: fadeIn(t, ctx.scene.start, 0.4)});
    note(stage, '도선', 250, D.wireY - 22, {size: 24, color: PAL.ink, alpha: fadeIn(t, ctx.scene.start, 0.4)});
  },

  cell(stage, t, p, ctx) {
    const R = runs(ctx.tl), tl = ctx.tl, charging = t >= R.chg0 - 0.6;
    const occ1 = occupancy(Infinity, R.dis), occ = t < R.chg0 ? occupancy(t, R.dis) : occupancy(t, R.chg, 'chg', occ1);
    cellBody(stage, t, {occ});
    motor(stage, motorAngle(t, [R.dis]), {charger: charging});
    if (charging) label(stage, '충전기', D.motor[0], D.wireY + 10, {size: 28, alpha: fadeIn(t, R.chg0 - 0.6, 0.4)});
    flowParticles(stage, t, R.dis);
    if (t >= R.chg0) flowParticles(stage, t, R.chg, 'chg');
    cellNames(stage, 1);
    const nAn = occ.an.filter(Boolean).length, nCa = occ.ca.filter(Boolean).length, soc = nAn / M.N_SITES;
    gauge(stage, [['음극의 리튬', `${nAn}`, PAL.warmHi], ['양극의 리튬', `${nCa}`, PAL.warmHi], ['전압(모형)', `${fmt(M.volt(soc), 2)} V`, PAL.ink]], 1);
    // 방향 화살표: 방전은 전자가 도선을 왼쪽 → 오른쪽, 충전은 거꾸로
    const da = fadeIn(t, R.dis0 - 0.4, 0.3) * fadeOut(t, R.chg0 - 0.7, 0.3), ca = fadeIn(t, R.chg0 - 0.3, 0.3);
    if (da > 0) withAlpha(stage.ctx, da, () => { arrow(stage.ctx, [300, D.wireY - 40], [420, D.wireY - 40], PAL.coolHi, 4); arrow(stage.ctx, [440, 700], [640, 700], PAL.warmHi, 4); });
    if (ca > 0) withAlpha(stage.ctx, ca, () => { arrow(stage.ctx, [420, D.wireY - 40], [300, D.wireY - 40], PAL.coolHi, 4); arrow(stage.ctx, [640, 700], [440, 700], PAL.warmHi, 4); });
    foot(stage, '전류의 방향은 전자와 반대(약속)', fadeIn(t, R.dis0 - 0.3, 0.4) * fadeOut(t, R.chg0 - 0.7, 0.3), 418);
  },

  wind(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx, zq = easeInOut((t - R.zoomOut) / 1.0);
    const Z1 = 25, ZC = 4.2, z = lerp(Z1, ZC, zq), cx = lerp(540, 125, zq), cy = lerp(790, 640, zq);
    // 펼친 띠(감기 전): 네 겹의 이름 — 확대한 단면
    const fa = fadeIn(t, ctx.scene.start + 0.2, 0.4) * fadeOut(t, R.w0, 0.4);
    if (fa > 0) withAlpha(c, fa, () => {
      const names = ['양극', '분리막', '음극', '분리막'];
      names.forEach((nm, j) => { rect(c, 150, 640 + j * 44, 780, 34, 4, LAYER_COLS[j]); note(stage, nm, 120, 668 + j * 44, {align: 'right', size: 26, color: PAL.ink}); });
      note(stage, '띠의 단면 (두께 크게 그림)', 540, 840, {size: 24});
    });
    const wq = clamp((t - R.w0) / (R.w1 - R.w0));
    const tail = (1 - wq) * 600;
    if (t >= R.w0 - 0.4) spiral(stage, cx, cy, z, Math.max(0.002, wq), fadeIn(t, R.w0 - 0.4, 0.4), tail * (1 - zq));
    const canA = fadeIn(t, R.can, 0.4);
    if (canA > 0) withAlpha(c, canA, () => { ring(c, cx, cy, (M.CYL.d / 2) * z, PAL.can, Math.max(3, 0.3 * z)); });
    note(stage, '금속 캔', cx, cy + (M.CYL.d / 2) * z + 40, {alpha: canA, size: 26, color: PAL.ink});
    if (zq <= 0) gauge(stage, [['감은 띠의 길이(모형)', `${fmt(wq * M.BAND_LEN / 1000, 2)} m`, PAL.warmHi], ['감은 바퀴(모형)', `${fmt(wq * M.TURNS, 0)}`, PAL.ink]], fadeIn(t, R.w0, 0.3));
    // 같은 자: 각형 단면(173 × 45 mm) — 납작하게 감기 → 잘라 쌓기
    if (zq > 0) {
      const bx = 560, by = 640, n = Math.floor(clamp((t - R.flat0) / (R.flat1 - R.flat0)) * FLAT_TURNS);
      withAlpha(c, zq, () => {
        if (n > 0) flatWind(stage, bx, by, ZC, n, 1);
        const ba = fadeIn(t, R.box, 0.4);
        if (ba > 0) withAlpha(c, ba, () => rect(c, bx - M.PRI.w / 2 * ZC, by - M.PRI.t / 2 * ZC, M.PRI.w * ZC, M.PRI.t * ZC, 4, null, PAL.box, Math.max(3, 0.6 * ZC)));
        note(stage, `각형 단면 ${M.PRI.w} × ${M.PRI.t} mm`, bx, by + M.PRI.t / 2 * ZC + 40, {size: 24, color: PAL.ink});
        note(stage, `원통 단면 지름 ${M.CYL.d} mm`, 70, cy - (M.CYL.d / 2) * ZC - 70, {size: 24, color: PAL.ink, align: 'left'});
        // 잘라 쌓기: 같은 겹을 낱장으로 잘라 차곡차곡(옆에서 본 모습, 설명 그림)
        const sq = clamp((t - R.stack0) / 1.4), ns = Math.floor(sq * 16);
        if (ns > 0) { for (let i = 0; i < ns; i++) rect(c, 220, 1100 - i * 11, 640, 9, 2, LAYER_COLS[i % 4]); note(stage, '또는 잘라 쌓기', 540, 1100 - 16 * 11 - 22, {size: 26, color: PAL.ink, alpha: fadeIn(t, R.stack0, 0.3)}); }
      });
    }
    foot(stage, '분리막은 실제로 두 장 · 감긴 횟수는 줄여 그림', fadeIn(t, R.w0, 0.4), zq > 0 ? 418 : 1200);
  },

  pack(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx;
    const COLS = 16, x0 = 135, px = 54, y0 = 560, py = 104;
    const nLinked = R.linkT.filter(x => t >= x).length;
    const cq = easeInOut((t - R.car) / 1.2);   // 차로 물러남
    // 차(위에서 본 모습, 같은 자): 길이 4.6 m · 너비 1.85 m · 축간 2.9 m(설명용 값), 팩은 모형의 원통형 팩 틀(같은 mm)
    const SC = 0.15, CAR = {l: 4600, w: 1850, wb: 2900}, ccx = 540, ccy = 780;
    const packW = M.CYL_TRAY.w * SC, packH = M.CYL_TRAY.h * SC, pdx = ccx - packW / 2, pdy = ccy - packH / 2 + 60;
    if (cq > 0) withAlpha(c, cq, () => {
      const L = CAR.l * SC, Wd = CAR.w * SC;
      for (const s of [-1, 1]) for (const ax of [-1, 1]) rect(c, ccx + s * (Wd / 2 - 8) - 14, ccy + 60 + ax * CAR.wb * SC / 2 - 48, 28, 96, 8, '#151517');
      rect(c, ccx - Wd / 2, ccy - L / 2 + 60, Wd, L, 90, PAL.car, PAL.carHi, 3);
      rect(c, ccx - Wd / 2 + 30, ccy - L / 2 + 60 + 150, Wd - 60, 120, 30, '#2E2F35');
      note(stage, '앞', ccx, ccy - L / 2 + 40, {size: 24});
    });
    // 셀 사슬(그림) → 모듈 → 팩 → 차 바닥의 팩(같은 자)
    for (let i = 0; i < M.SERIES; i++) {
      const r = Math.floor(i / COLS), k = r % 2 ? COLS - 1 - i % COLS : i % COLS, x = x0 + k * px, y = y0 + r * py;
      const on = fadeIn(t, R.linkT[i] - 0.12, 0.12); if (on <= 0) continue;
      const tx = pdx + (k + 0.5) / COLS * packW, ty = pdy + (r + 0.5) / 6 * packH, X = lerp(x, tx, cq), Y = lerp(y, ty, cq), z = lerp(1.05, 0.12, cq);
      cylSide(c, X, Y + 35 * z, z, on * (1 - 0.8 * cq));
      if (i > 0 && t >= R.linkT[i]) { const pr = i - 1, rr = Math.floor(pr / COLS), kk = rr % 2 ? COLS - 1 - pr % COLS : pr % COLS; withAlpha(c, 1 - cq, () => line(c, [[x0 + kk * px, y0 + rr * py - 40], [x, y - 40]], PAL.metal, 5)); }
    }
    if (cq > 0) withAlpha(c, cq, () => { rect(c, pdx, pdy, packW, packH, 4, rgba(PAL.can, 0.85), PAL.trayEdge, 2); for (let m = 1; m < 6; m++) line(c, [[pdx, pdy + m * packH / 6], [pdx + packW, pdy + m * packH / 6]], PAL.trayEdge, 2); });
    const ma = fadeIn(t, R.module, 0.4) * (1 - cq), pa = fadeIn(t, R.packT, 0.4) * (1 - cq);
    if (ma > 0) withAlpha(c, ma, () => { for (let r = 0; r < 6; r++) rect(c, x0 - 30, y0 + r * py - 56, (COLS - 1) * px + 60, 96, 10, null, PAL.boxHi, 3); note(stage, '모듈', x0 - 40, y0 - 70, {align: 'left', size: 26, color: PAL.ink}); });
    if (pa > 0) withAlpha(c, pa, () => { rect(c, x0 - 52, y0 - 84, (COLS - 1) * px + 104, 6 * py + 60, 16, null, PAL.warmHi, 4); note(stage, '팩', x0 + (COLS - 1) * px + 40, y0 - 100, {align: 'right', size: 28, color: PAL.warmHi, weight: 700}); });
    if (cq > 0) note(stage, '차 바닥의 팩', ccx + packW / 2 + 30, pdy + packH / 2, {align: 'left', size: 26, color: PAL.ink, alpha: cq});
    gauge(stage, [['직렬로 이은 셀', `${nLinked}개`, PAL.ink], ['전압', `${fmt(nLinked * M.CYL.V, 1)} V`, PAL.warmHi]], fadeIn(t, ctx.scene.start + 0.2, 0.3));
  },

  compare(stage, t, p, ctx) {
    const R = runs(ctx.tl), tl = ctx.tl, c = stage.ctx, sid = tl.sentenceAt ? null : null; void sid;
    const at = id => tl.at(id);
    if (t < at('s16') - 0.4) return cmpEnergy(stage, t, R, ctx);
    if (t < at('s17') - 0.4) return cmpCount(stage, t, R, ctx);
    if (t < at('s18') - 0.4) return cmpGap(stage, t, R, ctx);
    if (t < at('s20') - 0.4) return cmpHeat(stage, t, R, ctx);
    if (t < at('s21') - 0.4) return cmpPressure(stage, t, R, ctx);
    if (t < at('s22') - 0.4) return cmpLinks(stage, t, R, ctx);
    return cmpPouch(stage, t, R, ctx);
  },

  runaway(stage, t, p, ctx) { runawayScene(stage, t, runs(ctx.tl), ctx); },

  close(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx, last = ctx.tl.sentences[ctx.tl.sentences.length - 1], run = R.cflow;
    cellBody(stage, t, {occ: occupancy(t, run)});
    motor(stage, motorAngle(t, [run]));
    flowParticles(stage, t, run);
    cellNames(stage, 1);
    const ea = fadeIn(t, last.start - 0.3, 0.6);
    if (ea > 0) {
      unlitRect(stage, 0, 200, W, 240, 1);
      withAlpha(c, ea, () => {
        const g = c.createLinearGradient(0, 200, 0, 440); g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.15, 'rgba(9,9,11,0.82)'); g.addColorStop(0.85, 'rgba(9,9,11,0.82)'); g.addColorStop(1, 'rgba(9,9,11,0)');
        c.fillStyle = g; c.fillRect(0, 200, W, 240);
        stage.text('원통이든 상자든', 540, 262, {role: 'display', weight: 700, size: 44, color: PAL.ink, align: 'center', maxWidth: 1000, ...so});
        stage.text('전자는 바깥 도선으로, 리튬 이온은 안쪽 전해질로', 540, 324, {role: 'display', weight: 700, size: 40, color: PAL.warmHi, align: 'center', maxWidth: 1000, ...so});
        stage.text('다음 원리도 이어서 — 과학쑛츠', 540, 392, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: fadeIn(t, last.start, 0.5)});
      });
    } else {
      const ga = fadeIn(t, ctx.scene.start + 0.3, 0.4) * fadeOut(t, last.start - 0.6, 0.3);
      gauge(stage, [['모터를 지난 전자', `${passed(t, run, 'motor')}개`, PAL.coolHi], ['분리막을 건넌 이온', `${passed(t, run, 'sep')}개`, PAL.warmHi]], ga);
    }
  },
};

// ---------- compare 의 부분 장면(같은 자)
function cmpEnergy(stage, t, R, ctx) {
  const c = stage.ctx, z = 3.0, yb = 880, cx = 190, px = 340, s0 = ctx.scene.start;
  cylSide(c, cx, yb, z, fadeIn(t, s0, 0.4)); priBox(c, px, yb, z, fadeIn(t, s0 + 0.2, 0.4));
  note(stage, `원통형 · ${M.CYL.d} × ${M.CYL.h} mm`, cx, yb + 44, {size: 24, color: PAL.ink, alpha: fadeIn(t, s0 + 0.3, 0.4)});
  note(stage, `각형 · ${M.PRI.w} × ${M.PRI.t} × ${M.PRI.h} mm`, px + M.PRI.w * z / 2, yb + 44, {size: 24, color: PAL.ink, alpha: fadeIn(t, s0 + 0.3, 0.4)});
  // 에너지 막대(같은 자: 600 px = 각형 하나)
  const k = 600 / M.PRI_WH, bq = easeInOut((t - (s0 + 0.8)) / 1.2), y1 = 1010, y2 = 1085;
  withAlpha(c, fadeIn(t, s0 + 0.6, 0.3), () => {
    rect(c, 240, y1 - 16, Math.max(3, M.CYL_WH * k * bq), 32, 4, PAL.can); rect(c, 240, y2 - 16, M.PRI_WH * k * bq, 32, 4, PAL.box);
    note(stage, '원통형 하나', 220, y1 + 9, {align: 'right', size: 24, color: PAL.ink}); note(stage, '각형 하나', 220, y2 + 9, {align: 'right', size: 24, color: PAL.ink});
    note(stage, `${fmt(M.CYL_WH * bq)} Wh`, 240 + M.CYL_WH * k * bq + 20, y1 + 9, {align: 'left', size: 26, color: PAL.warmHi});
    note(stage, `${fmt(M.PRI_WH * bq)} Wh`, Math.min(870, 240 + M.PRI_WH * k * bq + 20), y2 + 9, {align: 'left', size: 26, color: PAL.coolHi});
    note(stage, `${M.CYL.V} V × ${M.CYL.Ah} Ah`, 240, y1 - 34, {align: 'left', size: 22});
    note(stage, `${M.PRI.V} V × ${M.PRI.Ah} Ah`, 240, y2 + 50, {align: 'left', size: 22});
  });
  const ra = fadeIn(t, R.energy, 0.3);
  if (ra > 0) gauge(stage, [['각형 하나 ÷ 원통형 하나', `${fmt(M.RATIO, 1)}배`, PAL.warmHi]], ra);
}
function cmpCount(stage, t, R, ctx) {
  const n = M.fillCounts(t, R.fill0, R.fill1);
  trays(stage, n.cyl, n.pri, {gauge: 1});
  if (n.q >= 1) lit(stage, c => withAlpha(c, fadeIn(t, R.fill1, 0.2) * fadeOut(t, R.fill1 + 0.6, 0.4), () => { const T = M.TRAYS; for (const [x, y, w, h] of [[T.cyl.x, T.cyl.y, M.CYL_TRAY.w * T.s, M.CYL_TRAY.h * T.s], [T.pri.x, T.pri.y, M.PRI_TRAY.w * T.s, M.PRI_TRAY.h * T.s]]) rect(c, x - 6, y - 6, w + 12, h + 12, 6, null, rgba(PAL.warmHi, 0.8), 2.5); }), {gain: 0.4});
  gauge(stage, [['팩의 에너지', `${fmt(M.PACK_WH / 1000)} kWh`, PAL.ink]], 1);
}
function cmpGap(stage, t, R, ctx) {
  const c = stage.ctx, z = 6.4, s0 = ctx.scene.start, a = fadeIn(t, s0, 0.4);
  // 왼쪽: 원통 벌집 배열(모형의 자리 그대로, 확대) — 틈을 칠함
  const L = {x: 70, y: 520, w: 430, h: 560}, Rr = {x: 580, y: 520, w: 430, h: 560};
  const ga = fadeIn(t, R.gapHi, 0.4), fl = fadeIn(t, R.flush, 0.4);
  withAlpha(c, a, () => {
    c.save(); c.beginPath(); c.rect(L.x, L.y, L.w, L.h); c.clip();
    rect(c, L.x, L.y, L.w, L.h, 0, mix(PAL.tray, PAL.warm, 0.35 * ga));
    for (let i = 0; i < 4 * M.CYL_COLS; i++) { const [x, y] = M.cylPos(i), X = L.x + (x - M.CYL.d / 2) * z, Y = L.y + (y - M.CYL.d / 2) * z; if (X > L.x + L.w + 80 || Y > L.y + L.h + 80) continue; circle(c, X, Y, M.CYL.d / 2 * z - 0.5, PAL.can); circle(c, X - 18, Y - 18, M.CYL.d / 2 * z * 0.42, PAL.canHi); }
    c.restore(); rect(c, L.x, L.y, L.w, L.h, 0, null, PAL.trayEdge, 2);
    c.save(); c.beginPath(); c.rect(Rr.x, Rr.y, Rr.w, Rr.h); c.clip();
    rect(c, Rr.x, Rr.y, Rr.w, Rr.h, 0, PAL.tray);
    for (let i = 0; i < 3; i++) { const X = Rr.x + i * M.PRI.t * z; rect(c, X, Rr.y, M.PRI.t * z, M.PRI.w * z, 0, PAL.box); rect(c, X, Rr.y, M.PRI.t * z * 0.35, M.PRI.w * z, 0, PAL.boxHi); line(c, [[X, Rr.y], [X, Rr.y + Rr.h]], mix(PAL.boxLo, PAL.coolHi, 0.6 * fl), 2); }
    c.restore(); rect(c, Rr.x, Rr.y, Rr.w, Rr.h, 0, null, PAL.trayEdge, 2);
  });
  note(stage, '원통형 · 벌집 배열', L.x + L.w / 2, L.y + L.h + 40, {size: 26, color: PAL.ink, alpha: a});
  note(stage, '각형 · 맞붙여 세움', Rr.x + Rr.w / 2, Rr.y + Rr.h + 40, {size: 26, color: PAL.ink, alpha: a});
  gauge(stage, [['빈 틈(원통형)', `${fmt(M.GAP_PCT, 1)}%`, PAL.warmHi], ['빈 틈(각형)', fl > 0 ? '거의 0%' : '—', PAL.coolHi]], fadeIn(t, R.gapHi, 0.3));
  foot(stage, '틈 = 1 − π/(2√3) · 가장 빽빽한 배열에서도 남는 몫', ga, 418);
}
function cmpHeat(stage, t, R, ctx) {
  const c = stage.ctx, z = 6, s0 = R.heat0 - 0.4, a = fadeIn(t, s0, 0.4), plate = t >= R.plate;
  const C = [250, 790], P = [720, 790], pw = M.PRI.t * z, ph = M.PRI.h * z;
  withAlpha(c, a, () => {
    circle(c, C[0], C[1], M.CYL.d / 2 * z, PAL.canLo); ring(c, C[0], C[1], M.CYL.d / 2 * z, PAL.can, 4);
    for (let r = 2; r < M.CYL.d / 2; r += 0.9) ring(c, C[0], C[1], r * z, rgba(PAL.graphiteHi, 0.8), 1.5);
    rect(c, P[0] - pw / 2, P[1] - ph / 2, pw, ph, 3, PAL.boxLo, PAL.box, 4);
    for (let x = -M.PRI.t / 2 + 1.2; x < M.PRI.t / 2 - 0.8; x += 1.4) line(c, [[P[0] + x * z, P[1] - ph / 2 + 6], [P[0] + x * z, P[1] + ph / 2 - 6]], rgba(PAL.oxideHi, 0.7), 1.5);
  });
  const pa = fadeIn(t, R.plate, 0.4);
  if (pa > 0) withAlpha(c, pa, () => { rect(c, P[0] - pw / 2 - 40, P[1] + ph / 2 + 4, pw + 80, 26, 4, mix(PAL.boxLo, PAL.cool, 0.35)); note(stage, '냉각판', P[0] + pw / 2 + 50, P[1] + ph / 2 + 24, {align: 'left', size: 24, color: PAL.coolHi}); });
  note(stage, `원통형 · 지름 ${M.CYL.d} mm`, C[0], C[1] + M.CYL.d / 2 * z + 44, {size: 24, color: PAL.ink, alpha: a});
  note(stage, `각형 · 두께 ${M.PRI.t} mm`, P[0] - pw / 2 - 20, P[1] + ph / 2 + 70, {size: 24, color: PAL.ink, alpha: a, align: 'left'});
  // 열 알갱이: i 번째는 R.heat0 + i·간격에 생겨 가장 가까운 겉면으로(같은 시계)
  const inside = [0, 0];
  lit(stage, cc => {
    const n = Math.floor((t - R.heat0) / M.HEAT_SPAWN) + 1;
    for (let i = Math.max(0, n - 120); i < n; i++) {
      const tb = R.heat0 + i * M.HEAT_SPAWN, age = t - tb; if (age < 0) continue;
      const pc = M.heatCyl(i), ec = M.heatExitCyl(pc), dc = ec.dist / M.V_ACROSS;
      if (age < dc) { const q = age / dc, x = lerp(pc[0], ec.to[0], q), y = lerp(pc[1], ec.to[1], q); circle(cc, C[0] + x * z, C[1] + y * z, 5, rgba(PAL.warm, 0.9)); circle(cc, C[0] + x * z, C[1] + y * z, 2.5, CORE(PAL.warm)); }
      const pp = M.heatPri(i), ep = M.heatExitPri(pp, tb >= R.plate), dp = ep.dist / ep.v;
      if (age < dp) { const q = age / dp, x = lerp(pp[0], ep.to[0], q), y = lerp(pp[1], ep.to[1], q); circle(cc, P[0] + x * z, P[1] + y * z, 5, rgba(PAL.warm, 0.9)); circle(cc, P[0] + x * z, P[1] + y * z, 2.5, CORE(PAL.warm)); }
    }
  }, {gain: 0.6});
  { const n = Math.floor((t - R.heat0) / M.HEAT_SPAWN) + 1; for (let i = Math.max(0, n - 120); i < n; i++) { const tb = R.heat0 + i * M.HEAT_SPAWN, age = t - tb; if (age < 0) continue;
    if (age < M.heatExitCyl(M.heatCyl(i)).dist / M.V_ACROSS) inside[0]++; const ep = M.heatExitPri(M.heatPri(i), tb >= R.plate); if (age < ep.dist / ep.v) inside[1]++; } }
  // 가운데 → 가장 가까운 겉면(모형이 계산한 거리)
  const da = fadeIn(t, R.core, 0.4);
  if (da > 0) withAlpha(c, da, () => {
    line(c, [[C[0], C[1]], [C[0] + M.CYL_CORE * z, C[1]]], PAL.ink, 3); circle(c, C[0], C[1], 5, PAL.ink);
    line(c, [[P[0], P[1]], [P[0] + M.PRI_CORE * z, P[1]]], PAL.ink, 3); circle(c, P[0], P[1], 5, PAL.ink);
  });
  if (t < R.core) gauge(stage, [['셀 속의 열 알갱이(원통형)', `${inside[0]}`, PAL.warmHi], ['셀 속의 열 알갱이(각형)', `${inside[1]}`, PAL.warmHi]], fadeIn(t, R.surf, 0.4));
  else gauge(stage, [['가운데 → 겉면(원통형)', `${fmt(M.CYL_CORE, 1)} mm`, PAL.warmHi], ['가운데 → 겉면(각형)', `${fmt(M.PRI_CORE, 1)} mm`, PAL.warmHi]], da);
  foot(stage, plate ? '냉각판 쪽은 층을 따라 흐름 · 실제로는 수십 배 빠름(화면은 줄임)' : '열의 길 = 가장 가까운 겉면으로 · 층을 가로질러(느림)', a, 418);
}
function cmpPressure(stage, t, R, ctx) {
  const c = stage.ctx, z = 4.6, a = fadeIn(t, R.pres0 - 0.6, 0.4);
  const C = [540, 620], P = [540, 940], w = M.PRI.w * z, h = M.PRI.t * z;
  const bq = fadeIn(t, R.bul0, 0.8) * (1 - fadeIn(t, R.frame + 0.3, 0.6)), amp = 30 * bq;   // 부풂(크게 그림): 가운데 30 px
  const pq = clamp((t - R.pres0) / 0.6);
  withAlpha(c, a, () => {
    circle(c, C[0], C[1], M.CYL.d / 2 * z, PAL.canLo); ring(c, C[0], C[1], M.CYL.d / 2 * z, PAL.can, 6);
    for (let k = 0; k < 12; k++) { const an = k * TAU / 12, r0 = 12, r1 = M.CYL.d / 2 * z - 12; withAlpha(c, pq, () => arrow(c, [C[0] + r0 * Math.cos(an), C[1] + r0 * Math.sin(an)], [C[0] + r1 * Math.cos(an), C[1] + r1 * Math.sin(an)], PAL.muted, 2.5)); }
    const top = [], bot = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = P[0] - w / 2 + u * w, b = amp * M.bulge(u); top.push([x, P[1] - h / 2 - b]); bot.push([x, P[1] + h / 2 + b]); }
    poly(c, [...top, ...bot.reverse()], PAL.boxLo); line(c, top, PAL.box, 6); line(c, bot.slice().reverse(), PAL.box, 6);
    line(c, [[P[0] - w / 2, P[1] - h / 2], [P[0] - w / 2, P[1] + h / 2]], PAL.box, 6); line(c, [[P[0] + w / 2, P[1] - h / 2], [P[0] + w / 2, P[1] + h / 2]], PAL.box, 6);
    for (let k = 1; k < 8; k++) { const x = P[0] - w / 2 + k * w / 8; withAlpha(c, pq, () => { arrow(c, [x, P[1] - 6], [x, P[1] - h / 2 + 10], PAL.muted, 2.5); arrow(c, [x, P[1] + 6], [x, P[1] + h / 2 - 10], PAL.muted, 2.5); }); }
  });
  const fa = fadeIn(t, R.frame, 0.4);
  if (fa > 0) withAlpha(c, fa, () => { const g = lerp(60, 0, smooth((t - R.frame) / 0.6)); rect(c, P[0] - w / 2 - 20, P[1] - h / 2 - 30 - g - amp, w + 40, 26, 4, PAL.frame); rect(c, P[0] - w / 2 - 20, P[1] + h / 2 + 4 + g + amp, w + 40, 26, 4, PAL.frame); });
  note(stage, '둥근 벽 · 모양 그대로', C[0], C[1] + M.CYL.d / 2 * z + 44, {size: 26, color: PAL.ink, alpha: a});
  note(stage, fa > 0 ? '틀이 눌러 줌' : '평평한 벽 · 가운데가 가장 크게 부풂', P[0], P[1] + h / 2 + 96, {size: 26, color: PAL.ink, alpha: a});
  gauge(stage, [['둥근 벽', '모양 그대로', PAL.warmHi], ['평평한 벽의 가운데', amp > 3 ? '부풂' : fa > 0 ? '눌려 평평' : '평평', PAL.coolHi]], fadeIn(t, R.pres0, 0.4));
  foot(stage, '충전·방전 때 전극이 부풀고 줄어듦 · 화살표 = 안의 압력', a, 418);
}
function cmpLinks(stage, t, R, ctx) {
  const q = clamp((t - R.links0) / (R.links1 - R.links0)), lc = Math.round(q * M.LINKS_CYL), lp = Math.round(q * M.LINKS_PRI);
  trays(stage, M.N_CYL, M.N_PRI, {gauge: 1, links: {cyl: lc, pri: lp}, values: t < R.links0 ? [`셀 하나 ${M.CYL_WH} Wh`, `셀 하나 ${M.PRI_WH} Wh`] : [`이을 곳 ${fmt(lc)}`, `이을 곳 ${fmt(lp)}`]});
  gauge(stage, [['살필 셀(원통형)', `${fmt(M.N_CYL)}개`, PAL.warmHi], ['살필 셀(각형)', `${fmt(M.N_PRI)}개`, PAL.coolHi]], fadeIn(t, R.safe0 - 0.2, 0.3));
  foot(stage, `이을 곳 = 셀마다 + 극과 − 극 ${M.LINKS_PER_CELL}곳`, fadeIn(t, R.links0, 0.4), 418);
}
function cmpPouch(stage, t, R, ctx) {
  const c = stage.ctx, a = fadeIn(t, R.pouch - 0.4, 0.4), x = 300, y = 560, w = 480, h = 560;
  const wob = 1 - fadeIn(t, R.pframe, 0.5);
  withAlpha(c, a, () => {
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([x + u * w, y + 10 * Math.sin(u * Math.PI) * wob]); }
    for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([x + w + 8 * Math.sin(u * Math.PI) * wob, y + u * h]); }
    for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([x + w - u * w, y + h - 10 * Math.sin(u * Math.PI) * wob]); }
    for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([x - 8 * Math.sin(u * Math.PI) * wob, y + h - u * h]); }
    poly(c, pts, PAL.pouch); rect(c, x + 26, y + 26, w - 52, h - 52, 8, mix(PAL.pouch, '#FFFFFF', 0.12));
    rect(c, x + w * 0.22, y - 40, 50, 46, 3, PAL.al); rect(c, x + w * 0.66, y - 40, 50, 46, 3, PAL.cu);
  });
  const fa = fadeIn(t, R.pframe, 0.5);
  if (fa > 0) withAlpha(c, fa, () => { rect(c, x - 40, y - 20, w + 80, h + 50, 12, null, PAL.frame, 18); });
  note(stage, '파우치형 · 얇은 필름 주머니', 540, y + h + 70, {size: 28, color: PAL.ink, alpha: a});
  note(stage, '바깥 틀', x - 40, y - 46, {size: 24, color: PAL.ink, align: 'left', alpha: fa});
}

// ---------- runaway: 되먹임(설명 모형)
function runawayScene(stage, t, R, ctx) {
  const c = stage.ctx, strong = t >= R.rw1;
  const tauW = clamp(t - R.rw0, 0, Infinity) * R.tauRate, tauS = clamp(t - R.rw1, 0, Infinity) * R.tauRate;
  const run = strong ? M.RUN_STRONG : M.RUN_WEAK, tau = strong ? tauS : Math.min(tauW, M.TAU_HOT), st = M.stateAt(run, tau);
  const heatQ = clamp(st.T / M.RW.Tmax);
  // 셀 단면(무광) + 속의 열(빛 — 온도에 따라)
  const C = [250, 640], r = 130;
  circle(c, C[0], C[1], r, PAL.canLo); ring(c, C[0], C[1], r, PAL.can, 6);
  for (let rr = 18; rr < r; rr += 14) ring(c, C[0], C[1], rr, rgba(PAL.graphiteHi, 0.7), 2);
  lit(stage, cc => withAlpha(cc, 0.15 + 0.75 * heatQ, () => { circle(cc, C[0], C[1], r * (0.35 + 0.55 * heatQ), rgba(PAL.warm, 0.55)); circle(cc, C[0], C[1], r * (0.18 + 0.3 * heatQ), rgba(CORE(PAL.warm), 0.5)); }), {gain: 0.4 + 0.6 * heatQ});
  note(stage, '셀 하나의 단면', C[0], C[1] + r + 44, {size: 24, color: PAL.ink});
  const sa = fadeIn(t, R.sensors, 0.4);
  if (sa > 0) { withAlpha(c, sa, () => { circle(c, C[0] + r * 0.72, C[1] - r * 0.72, 12, PAL.ink); line(c, [[C[0] + r * 0.72, C[1] - r * 0.72], [C[0] + r + 30, C[1] - r - 30]], PAL.ink, 3); }); note(stage, '온도 측정', C[0] + r + 40, C[1] - r - 40, {align: 'left', size: 24, color: PAL.ink, alpha: sa}); }
  // 되먹임 고리: 온도↑ → 반응 빨라짐 → 열↑ → 온도↑ (고리를 도는 점 = 같은 시계의 위상)
  const L = [770, 640], lr = 150, nodes = ['온도 오름', '반응 빨라짐', '열이 더 남'];
  withAlpha(c, 1, () => { ring(c, L[0], L[1], lr, rgba(PAL.muted, 0.5), 3); nodes.forEach((s, i) => { const an = -Math.PI / 2 + i * TAU / 3; note(stage, s, L[0] + (lr + 4) * Math.cos(an), L[1] + (lr + 4) * Math.sin(an) + 9, {size: 25, color: PAL.ink}); }); });
  const ph = st.ph % 1, an = -Math.PI / 2 + ph * TAU;
  dotLit(stage, L[0] + lr * Math.cos(an), L[1] + lr * Math.sin(an), 11, PAL.warm);
  // 그래프: 온도(설명 모형 — 숫자 없음). 약한 냉각 = 치솟음, 충분한 냉각 = 멈춤
  const G = {x: 110, y: 880, w: 860, h: 300}, tauMax = (ctx.scene.end - R.rw1) * R.tauRate;
  const X = tt => G.x + tt / tauMax * G.w, Y = T => G.y + G.h - clamp(T / (M.RW.Tmax * 1.05)) * G.h;
  rect(c, G.x, G.y, G.w, G.h, 6, 'rgba(20,20,23,0.8)', PAL.border, 2);
  rect(c, G.x, Y(M.RW.Tmax), G.w, Y(M.RW.Tmax * 0.6) - Y(M.RW.Tmax), 0, rgba(PAL.warm, 0.12));
  note(stage, '위험', G.x + 16, Y(M.RW.Tmax) + 34, {align: 'left', size: 24, color: PAL.warmHi});
  note(stage, '정상', G.x + 16, G.y + G.h - 18, {align: 'left', size: 24, color: PAL.ink});
  note(stage, '온도', G.x - 10, G.y - 16, {align: 'left', size: 24});
  note(stage, '시간 →', G.x + G.w, G.y + G.h + 36, {align: 'right', size: 24});
  const curve = (rn, tt, col, dash) => { const pts = []; for (const s of rn) { if (s.tau > tt) break; pts.push([X(s.tau), Y(Math.min(s.T, M.RW.Tmax * 1.04))]); } if (pts.length > 1) line(c, pts, col, 5, {dash}); };
  curve(M.RUN_WEAK, Math.min(tauW, M.TAU_HOT), strong ? rgba(PAL.warmHi, 0.45) : PAL.warmHi, strong ? [12, 10] : null);
  if (strong) curve(M.RUN_STRONG, tauS, PAL.coolHi, null);
  note(stage, '냉각이 약할 때', X(M.TAU_HOT) + 16, Y(M.RW.Tmax) + 34, {align: 'left', size: 24, color: PAL.warmHi, alpha: fadeIn(t, R.rwHot - 0.5, 0.4)});
  if (strong) note(stage, '열을 더 빨리 빼낼 때', X(tauS) + 16, Y(st.T) - 20, {align: 'left', size: 24, color: PAL.coolHi, alpha: fadeIn(t, R.rw1 + 0.5, 0.4)});
  gauge(stage, [['생기는 열(모형)', `${fmt(st.g, 1)}`, PAL.warmHi], ['빼내는 열(모형)', `${fmt(st.c, 1)}`, PAL.coolHi]], fadeIn(t, ctx.scene.start + 0.3, 0.4));
}

export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, MO = MORPH(ctx.tl), last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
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
  if (s) { unlitRect(stage, 0, 40, W, 60, 1); stage.text(s, 540, 66, {role: 'display', weight: 500, size: 28, color: PAL.warmHi, align: 'center', ...so}); }
}
