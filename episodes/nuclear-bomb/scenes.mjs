// 83 핵폭탄 — 장면.
// 한 자: 수·비·질량·에너지·자리는 model.mjs 의 계산값이다(손으로 놓지 않는다). 시각은 plan.mjs(같은 시계 — make_sound.mjs 도 같은 표를 쓴다).
// 빛나는 것(lit): 날아가는 중성자(신호), 쪼개짐·합쳐짐의 섬광과 에너지 화살표·에너지 막대, 격자의 '방금 찬 띠'(풀려나는 에너지).
// 무광: 원자핵(알갱이), 저울, 덩어리, 질량 막대, 계기, 글자, 바탕.
// 범위(brief.md '다루지 않는 범위'): 장치의 구조·배치·재료·수치는 그리지 않는다. 폭발 불덩이·버섯구름·사람·도시의 파괴는 그리지 않는다.
import * as K from './kit.mjs';
import * as Mdl from './model.mjs';
import {plan} from './plan.mjs';
const {PAL, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, rgba, mix, ring, sphere, arrow} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.45, r0: 0.05, r1: 0.62}};   // 밝은 곳 = 무대(머리글 아래 ~ 자막 위)
export const captionLayout = {};

const step = (t, t0, d = 0.5) => smooth((t - t0) / d);
const ease = (t, t0, d) => easeInOut((t - t0) / d);
const GRID_N = Mdl.GRID.cols * Mdl.GRID.rows;
const ROWS = {mass: 624, sub: 664};

/** 슬로 배율을 말로: 8e7 → '약 8천만', 4e6 → '약 4백만'. */
function koTimes(x) {
  const e = Math.floor(Math.log10(x)), d = Math.round(x / 10 ** e);
  const unit = e >= 8 ? ['억', e - 8] : e >= 4 ? ['만', e - 4] : ['', e];
  const pre = {0: '', 1: '십', 2: '백', 3: '천'}[unit[1]];
  return `약 ${d === 1 && pre ? '' : d}${pre}${unit[0]}`;
}

// =====================================================================================================
// 질량 줄 + 에너지 격자(hook · hiroshima · close 가 함께 쓰는 무대 — 같은 자)
// =====================================================================================================
function massRow(stage, q, a = 1, showCoin = true) {
  if (a <= 0.01) return;
  const m = Mdl.HIRO.massG * clamp(q);
  if (showCoin) K.coin(stage, 142, ROWS.mass, 20, a);
  withAlpha(stage.ctx, a, () => K.uText(stage, `${m.toFixed(2)} g`, 176, ROWS.mass, {role: 'display', weight: 700, size: 34, color: PAL.coolHi, ...K.so}));
  K.massBar(stage, 310, ROWS.mass - 12, 290, 24, q, a);
  if (showCoin) K.note(stage, `1원 동전 ${Mdl.COIN_G} g`, 120, ROWS.sub, {align: 'left', alpha: a});
}
function tntRow(stage, cells, a = 1) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => K.uText(stage, `${K.fmt(cells)} t`, 930, ROWS.mass, {role: 'display', weight: 700, size: 34, color: PAL.warmHi, align: 'right', ...K.so}));
  K.note(stage, 'TNT 환산', 930, ROWS.sub, {align: 'right', alpha: a});
}

// =====================================================================================================
// hook — 결과 먼저: 0.7 g 이 줄며 격자 1만 5천 칸(TNT 1톤씩)이 찬다 → 되감기 → 처음 상태(우라늄 원자핵 하나)
// =====================================================================================================
function hookFill(t, p) {
  const f = easeOut((t - p.hFill0) / (p.hFill1 - p.hFill0)), back = easeInOut((t - p.hBack0) / (p.hBack1 - p.hBack0));
  return clamp(f * (1 - back));
}
const U_POS = [600, 840];
function hook(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, q = hookFill(t, p);
  const startA = step(t, p.hBack1 - 0.2, 0.6);   // 처음 상태: 격자는 옅어지고 원자핵 하나
  K.energyGrid(stage, q * GRID_N, {alpha: 1 - 0.7 * startA, front: 6});
  massRow(stage, 1 - q);
  tntRow(stage, q * Mdl.HIRO.tonnes);
  K.nucleus(stage, ...U_POS, K.nucR(235, 18), 92, 143, {alpha: startA, stretch: 0.03 * Math.sin(t * 2.2)});
  K.tagBox(stage, '우라늄 235 원자핵 · 도식', U_POS[0], U_POS[1] + 160, {alpha: startA * K.fadeOut(t, p.morph[1] - 0.2), size: 26});
  K.captionBand(c);
  const m = smooth((t - p.morph[0]) / (p.morph[1] - p.morph[0]));
  if (m > 0) withAlpha(c, m, () => K.topBand(c));
  K.posterTitle(stage, m);
  if (m >= 1) K.head(stage, '히로시마 원자폭탄 기준 · 약 15 kt(추정 13~16)', K.POSTER.head);
}

// =====================================================================================================
// origin — s02 중성자 → 우라늄이 출렁이다 둘로(바륨 + 크립톤 + 중성자 셋), s03 이름(세포 분열), s04 저울: 조각이 조금 가볍다
// =====================================================================================================
const R_U = K.nucR(235, 18), R_BA = K.nucR(141, 18), R_KR = K.nucR(92, 18);
function origin(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx;
  const a4 = step(t, p.o4 - 0.2, 0.6);                 // 저울로 넘어감
  const aStage = 1 - a4;
  // ---- s02~s03: 중성자 → 출렁임 → 갈라짐
  const arrive = p.o2Fire + 0.9, split = p.o2Split;
  if (aStage > 0.01) withAlpha(c, aStage, () => {
    if (t < split) {
      const wob = t > arrive ? smooth((t - arrive) / (split - arrive)) : 0;
      K.nucleus(stage, ...U_POS, R_U, 92, 143 + (t > arrive ? 1 : 0), {stretch: wob * (0.35 + 0.08 * Math.sin((t - arrive) * 9))});
    } else {
      const s = easeOut((t - split) / 0.9), dx = lerp(0, 230, s);
      K.nucleus(stage, U_POS[0] - dx - 40 * s, U_POS[1], R_BA, 56, 85, {seed: 141});
      K.nucleus(stage, U_POS[0] + dx + 30 * s, U_POS[1], R_KR, 36, 56, {seed: 92});
    }
  });
  if (aStage > 0.01) {
    // 들어오는 중성자
    if (t >= p.o2Fire - 0.05 && t < arrive) { const u = (t - p.o2Fire) / (arrive - p.o2Fire); K.neutron(stage, lerp(70, U_POS[0] - R_U, u), U_POS[1] - 4, aStage); }
    // 나가는 중성자 셋(방향은 고정 — 도식)
    if (t >= split) [[-0.3, -1], [0.95, 0.75], [-0.7, 0.9]].forEach(([dx, dy], i) => {
      const u = (t - split) / 1.6, L = Math.hypot(dx, dy); if (u > 1) return;
      K.neutron(stage, U_POS[0] + dx / L * (40 + 420 * u), U_POS[1] + dy / L * (40 + 420 * u), aStage * (1 - u * u));
    });
    K.flash(stage, U_POS[0], U_POS[1], 150, (t - split) / 0.7, aStage);
    const sA = t < split ? 1 : 0, fA = t >= split ? step(t, split + 0.3, 0.4) : 0;
    K.tagBox(stage, '우라늄 235', U_POS[0], U_POS[1] + 160, {alpha: aStage * sA * K.fadeIn(t, ctx.scene.start, 0.4)});
    K.tagBox(stage, '바륨 141', U_POS[0] - 270, U_POS[1] + 150, {alpha: aStage * fA});
    K.tagBox(stage, '크립톤 92', U_POS[0] + 260, U_POS[1] + 150, {alpha: aStage * fA});
    K.note(stage, '도식 · 크기 과장', 540, 1150, {alpha: aStage * K.fadeIn(t, ctx.scene.start, 0.5)});
    // s03: 이름의 유래 — 세포가 둘로 나뉨(무광 도식)
    const aCell = K.win(t, p.o3Cell - 0.3, p.o4 - 0.4);
    if (aCell > 0.01) withAlpha(c, aCell * aStage, () => {
      const pinch = ease(t, p.o3Cell, 1.4), cx = 300, cy = 520, gap = 46 * pinch;
      for (const sgn of [-1, 1]) { const x = cx + sgn * gap; c.beginPath(); c.ellipse(x, cy, 62 - 14 * pinch, 44, 0, 0, Math.PI * 2); c.fillStyle = rgba('#8E8A82', 0.85); c.fill(); circle(c, x, cy, 10, '#5C5953'); }
      arrow(c, [420, 520], [520, 520], PAL.muted, 3);
      K.uText(stage, 'fission = 분열', 560, 520, {role: 'display', weight: 700, size: 40, color: PAL.ink, ...K.so});
    });
  }
  // ---- s04: 저울 — 반응 전(우라늄 + 중성자) / 뒤(바륨 + 크립톤 + 중성자 셋). 기울기는 과장(질량 차 0.08 %).
  if (a4 > 0.01) withAlpha(c, a4, () => balance(stage, t, p));
  K.headList(stage, t, [[ctx.scene.start, '1938 · 베를린', '중성자를 맞은 우라늄'], [p.o3Two - 0.2, '마이트너와 프리슈', '원자핵이 둘로 — 핵분열'], [p.o4 - 0.2, '질량을 재 보면 · 계산값(AME2020)', '조각들이 조금 가볍다']]);
  K.captionBand(c);
}
function balance(stage, t, p) {
  const c = stage.ctx, F = Mdl.FISSION, tilt = ease(t, p.o4Light, 1.0) * 0.06;   // 라디안 — 과장
  const piv = [540, 560], half = 300, L = [piv[0] - half * Math.cos(tilt), piv[1] + half * Math.sin(tilt)], R = [piv[0] + half * Math.cos(tilt), piv[1] - half * Math.sin(tilt)];
  // 기둥과 받침
  rect(c, 530, 560, 20, 420, 4, '#4A4A4F'); rect(c, 440, 975, 200, 18, 6, '#3E3E43');
  line(c, [L, R], '#8A8A90', 10); circle(c, ...piv, 14, '#9A9AA0');
  const pan = (x, y) => { line(c, [[x, y], [x - 100, y + 150]], '#77777D', 2); line(c, [[x, y], [x + 100, y + 150]], '#77777D', 2); rect(c, x - 125, y + 150, 250, 14, 6, '#77777D'); return y + 150; };
  const yl = pan(...L), yr = pan(...R);
  // 왼쪽 접시: 우라늄 + 중성자 (반응 전 — 한색 잔상 테두리)
  K.nucleus(stage, L[0] - 20, yl - 62, 58, 92, 143); sphere(c, L[0] + 70, yl - 14, 12, PAL.neutron, {shade: '#1a1a1c'});
  // 오른쪽 접시: 바륨 + 크립톤 + 중성자 셋
  K.nucleus(stage, R[0] - 48, yr - 48, 46, 56, 85, {seed: 141}); K.nucleus(stage, R[0] + 52, yr - 40, 39, 36, 56, {seed: 92});
  for (let i = 0; i < 3; i++) sphere(c, R[0] - 100 + i * 26, yr - 12, 11, PAL.neutron, {shade: '#1a1a1c'});
  K.uText(stage, `${F.before.toFixed(3)} u`, L[0], yl + 46, {role: 'display', weight: 700, size: 32, color: PAL.coolHi, align: 'center', ...K.so});
  K.uText(stage, `${F.after.toFixed(3)} u`, R[0], yr + 46, {role: 'display', weight: 700, size: 32, color: PAL.coolHi, align: 'center', ...K.so});
  K.note(stage, '반응 전', L[0], yl + 84); K.note(stage, '반응 뒤', R[0], yr + 84);
  const aD = step(t, p.o4Light + 0.5, 0.5);
  K.bigNumber(stage, `차 ${F.dm.toFixed(3)} u`, 540, 1090, {size: 52, color: PAL.coolHi, alpha: aD, sub: `양성자 질량의 약 ${Math.round(1 / F.protonFrac)}분의 1 · 기울기는 과장`, subSize: 26});
  // 에너지: 사라진 질량만큼(오른쪽 접시에서 위로)
  const e = ease(t, p.o4E, 0.9);
  if (e > 0) K.energyArrow(stage, [R[0] + 62, yr - 40], [R[0] + 62, lerp(yr - 40, yr - 190, e)], 10, step(t, p.o4E, 0.3));
  K.note(stage, '에너지', R[0] + 62, yr - 214, {alpha: step(t, p.o4E + 0.4, 0.4), color: PAL.warmHi});
}

// =====================================================================================================
// essence — s05 결합 에너지 곡선(AME2020), s06 알갱이 수는 그대로 · 질량 × c² → 에너지, s07 철 쪽으로, s08 같은 1 kg
// =====================================================================================================
const CH = {x0: 150, x1: 860, y0: 990, y1: 520, A1: 240, B1: 9};
const cx = A => CH.x0 + A / CH.A1 * (CH.x1 - CH.x0), cy = B => CH.y0 - B / CH.B1 * (CH.y0 - CH.y1);
function chart(stage, t, p, a, draw = 1) {
  const c = stage.ctx;
  withAlpha(c, a, () => {
    rect(c, CH.x0 - 70, CH.y1 - 50, CH.x1 - CH.x0 + 110, CH.y0 - CH.y1 + 120, 14, rgba('#141416', 0.7), rgba(PAL.border, 0.9), 2);
    line(c, [[CH.x0, CH.y1], [CH.x0, CH.y0], [CH.x1, CH.y0]], PAL.muted, 2);
    for (const B of [0, 3, 6, 9]) { line(c, [[CH.x0 - 6, cy(B)], [CH.x0, cy(B)]], PAL.muted, 2); stage.text(String(B), CH.x0 - 14, cy(B), {size: 24, weight: 500, color: PAL.muted, align: 'right'}); }
    for (const A of [0, 60, 120, 180, 240]) { line(c, [[cx(A), CH.y0], [cx(A), CH.y0 + 6]], PAL.muted, 2); stage.text(String(A), cx(A), CH.y0 + 26, {size: 24, weight: 500, color: PAL.muted, align: 'center'}); }
    stage.text('알갱이 수(질량수)', CH.x1, CH.y0 + 56, {size: 24, weight: 500, color: PAL.muted, align: 'right'});
    stage.text('알갱이 하나가 묶인 세기(MeV)', CH.x0 - 50, CH.y1 - 24, {size: 24, weight: 500, color: PAL.muted, align: 'left'});
    // 곡선(계산값): 그리는 정도 draw
    const pts = Mdl.CURVE.filter(([A]) => A <= 2 + draw * 240).map(([A, B]) => [cx(A), cy(B)]);
    if (pts.length > 1) line(c, pts, PAL.ink, 3);
  });
}
function essence(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, F = Mdl.FISSION;
  const a8 = step(t, p.e8 - 0.3, 0.6), aC = (1 - a8) * K.fadeIn(t, ctx.scene.start, 0.5);
  const draw = ease(t, p.e5Strong - 0.3, 1.6);
  if (aC > 0.01) {
    chart(stage, t, p, aC * (1 - 0.45 * K.win(t, p.e6, p.e7 - 0.2)), draw);
    // 위로 갈수록 단단 → 가벼움 (s05)
    const aUp = aC * K.win(t, p.e5Tight - 0.2, p.e7 - 0.3);
    if (aUp > 0.01) withAlpha(c, aUp, () => { arrow(c, [905, 900], [905, 600], PAL.coolHi, 4); });
    K.note(stage, '위로 = 더 단단 = 더 가벼움', 880, 740, {align: 'right', alpha: aUp, color: PAL.coolHi, size: 26});
    // 철 근처 꼭대기
    const fe = [cx(56), cy(Mdl.BA('Fe56'))];
    const aFe = aC * step(t, p.e7 - 0.2, 0.5);
    if (aFe > 0.01) { K.tagBox(stage, '철 근처가 가장 단단', fe[0] + 150, fe[1] + 90, {alpha: aFe, size: 24}); withAlpha(c, aFe, () => ring(c, ...fe, 12, PAL.warm, 3)); }
    // s07: 무거운 핵 → 쪼개짐, 가벼운 핵 → 합쳐짐 (점은 계산값)
    const u = [cx(235), cy(Mdl.BA('U235'))], ba = [cx(141), cy(Mdl.BA('Ba141'))], kr = [cx(92), cy(Mdl.BA('Kr92'))];
    const d2 = [cx(2.5), cy((Mdl.BA('H2') + Mdl.BA('H3')) / 2)], he = [cx(4), cy(Mdl.BA('He4'))];
    const qH = ease(t, p.e7Heavy, 0.9), qL = ease(t, p.e7Light, 0.9);
    withAlpha(c, aC * step(t, p.e7 - 0.3, 0.4), () => { circle(c, ...u, 8, PAL.coolHi); circle(c, ...d2, 8, PAL.coolHi); });
    if (qH > 0) { K.energyArrow(stage, u, [lerp(u[0], ba[0], qH), lerp(u[1], ba[1], qH)], 5, aC); K.energyArrow(stage, u, [lerp(u[0], kr[0], qH), lerp(u[1], kr[1], qH)], 5, aC); }
    if (qL > 0) K.energyArrow(stage, d2, [lerp(d2[0], he[0] + 8, qL), lerp(d2[1], he[1] + 10, qL)], 5, aC);
    K.note(stage, '쪼개질 때', u[0] - 20, u[1] + 40, {alpha: aC * step(t, p.e7Heavy, 0.4), align: 'right', color: PAL.warmHi, size: 26});
    K.note(stage, '합쳐질 때', d2[0] + 30, d2[1] + 30, {alpha: aC * step(t, p.e7Light, 0.4), align: 'left', color: PAL.warmHi, size: 26});
    // s06: 알갱이 수는 그대로, 질량은 줄고, × c² → 에너지 (아래 판)
    const a6 = aC * K.win(t, p.e6 - 0.2, p.e7 - 0.3);
    if (a6 > 0.01) withAlpha(c, a6, () => {
      rect(c, 80, 1078, 860, 156, 14, rgba('#141416', 0.9), rgba(PAL.border, 0.9), 2);
      const qn = ease(t, p.e6Count, 0.8), qm = ease(t, p.e6Less, 0.8);
      stage.text('알갱이 수', 120, 1112, {size: 26, weight: 500, color: PAL.muted});
      K.uText(stage, `236 → ${qn > 0.5 ? 236 : '…'}`, 300, 1112, {role: 'display', weight: 700, size: 34, color: PAL.ink});
      stage.text('질량', 120, 1160, {size: 26, weight: 500, color: PAL.muted});
      K.uText(stage, `${F.before.toFixed(3)} → ${lerp(F.before, F.after, qm).toFixed(3)} u`, 300, 1160, {role: 'display', weight: 700, size: 34, color: PAL.coolHi});
      stage.text('계산값(AME2020)', 120, 1208, {size: 24, weight: 500, color: PAL.muted});
      stage.text('× c²', 720, 1140, {role: 'display', weight: 700, size: 40, color: PAL.ink, alpha: step(t, p.e6c2, 0.4), align: 'center'});
    });
    const qe = ease(t, p.e6E - 0.2, 0.8) * a6;
    if (qe > 0.01) ((cc) => { cc.save(); cc.globalAlpha *= a6; rect(cc, 790, 1214 - 110 * qe, 40, 110 * qe, 4, PAL.warm); cc.restore(); })(c);
    K.note(stage, '에너지', 845, 1100, {alpha: a6 * step(t, p.e6E - 0.2, 0.4), color: PAL.warmHi, align: 'left'});
  }
  // ---- s08: 같은 1 kg — 화약 대 우라늄(로그 자, MJ)
  if (a8 > 0.01) perKg(stage, t, p, a8);
  K.headList(stage, t, [[ctx.scene.start, '결합 에너지 · 계산값(AME2020)', '단단히 묶일수록 가볍다'], [p.e7 - 0.2, '쪼개도 합쳐도', '철 쪽으로 갈수록 단단하다'], [p.e8 - 0.2, '같은 1 kg 에서 나오는 에너지', '화약 대 핵분열']]);
  K.captionBand(c);
}
function perKg(stage, t, p, a) {
  const c = stage.ctx, x0 = 140, x1 = 900, e0 = 0, e1 = 9, X = v => K.logX(v, e0, e1, x0, x1);
  withAlpha(c, a, () => {
    K.logAxis(stage, 980, e0, e1, x0, x1, {label: e => e === 0 ? '1' : '10' + K.sup(e)});
    stage.text('MJ (같은 1 kg)', x1, 1050, {size: 24, weight: 500, color: PAL.muted, align: 'right'});
    // 화약(견주는 쪽 = 한색, 무광)
    const qT = ease(t, p.e8Tnt, 0.5);
    rect(c, x0, 700, (X(Mdl.PER_KG.tnt) - x0) * qT, 70, 6, PAL.cool);
    stage.text('화약(TNT)', x0, 668, {size: 26, weight: 700, color: PAL.coolHi});
    stage.text('우라늄이 모두 쪼개질 때', x0, 828, {size: 26, weight: 700, color: PAL.warmHi, alpha: step(t, p.e8U - 0.2, 0.4)});
  });
  // 우라늄(에너지 = 난색, lit): 한 자릿수씩 자람(소리 틱과 같은 시각)
  const dec = clamp((t - p.e8U - 0.2) / (7 * 0.17)), v = Mdl.PER_KG.tnt * 10 ** (Math.log10(Mdl.RATIO_FISSION_TNT) * dec);
  const qU = step(t, p.e8U, 0.25);
  if (qU > 0) ((cc) => { cc.save(); cc.globalAlpha *= a * qU; rect(cc, x0, 860, X(v) - x0, 70, 6, PAL.warm); cc.restore(); })(c);
  K.bigNumber(stage, '약 2천만 배', 540, 1140, {alpha: a * step(t, p.e8Ratio - 0.2, 0.4), size: 64});
}

// =====================================================================================================
// chain — 연쇄반응(모형: 단계마다 두 배). 덩어리 속 원자핵(도식)과 아래 계기(쪼개짐 수 · 경과 시간 — 같은 단계 시계)
// =====================================================================================================
const LUMP = {cx: 540, cy: 735, R: 275};
const NUC = Mdl.lumpNuclei(230, LUMP.R - 18, 83).map(q => ({x: q.x + LUMP.cx, y: q.y + LUMP.cy}));
const TREE = Mdl.chainTree(NUC, 6, 0);
const TREE_BY_I = new Map(TREE.map(n => [n.i, n]));
// 단계 7 이상(빠르게): 남은 원자핵은 가운데서 먼 순서로 차례차례(거의 모두 쪼개진다)
const REST = NUC.map((q, i) => i).filter(i => !TREE_BY_I.has(i)).sort((a, b) => Math.hypot(NUC[a].x - LUMP.cx, NUC[a].y - LUMP.cy) - Math.hypot(NUC[b].x - LUMP.cx, NUC[b].y - LUMP.cy));
function genNow(t, p) {
  if (t < p.c9Split) return -1;
  if (t < p.genAt[1]) return 0;
  if (t < p.fast0) { let g = 0; for (let k = 1; k < p.genAt.length; k++) if (t >= p.genAt[k]) g = k; return g; }
  return Math.min(Mdl.GENS, 6 + (Mdl.GENS - 6) * clamp((t - p.fast0) / (p.fast1 - p.fast0)));
}
function fissionTime(node, p) { return node.g === 0 ? p.c9Split : p.genAt[node.g]; }
function chain(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  // 덩어리(무광)
  withAlpha(c, a0, () => { circle(c, LUMP.cx + 8, LUMP.cy + 14, LUMP.R, 'rgba(0,0,0,0.35)'); circle(c, LUMP.cx, LUMP.cy, LUMP.R, '#2A2A2F'); ring(c, LUMP.cx, LUMP.cy, LUMP.R, rgba(PAL.border, 1), 2); });
  const restT = i => p.fast0 + (p.fast1 - p.fast0) * 0.85 * (REST.indexOf(i) + 1) / REST.length;
  // 원자핵: 쪼개지기 전 = 둥근 알갱이, 쪼개진 뒤 = 조각 둘이 벌어짐
  NUC.forEach((q, i) => {
    const node = TREE_BY_I.get(i), tf = node ? fissionTime(node, p) : restT(i);
    if (t < tf) withAlpha(c, a0, () => sphere(c, q.x, q.y, 9, '#9A968F', {shade: '#1a1a1c'}));
    else {
      const s = easeOut((t - tf) / 0.6), an = (i * 2.399) % Math.PI;
      withAlpha(c, a0 * (1 - 0.4 * s), () => { for (const sg of [-1, 1]) sphere(c, q.x + sg * Math.cos(an) * 9 * s, q.y + sg * Math.sin(an) * 9 * s, 6.5, '#7E7A74', {shade: '#1a1a1c'}); });
      K.flash(stage, q.x, q.y, node && node.g <= 3 ? 60 : 34, (t - tf) / 0.5, a0);
    }
  });
  // 중성자: 첫 하나는 밖에서, 나머지는 부모 → 자식(부모가 쪼개진 뒤 떠나 자식이 쪼개질 때 닿음)
  if (t >= ctx.scene.start && t < p.c9Hit) { const u = clamp((t - ctx.scene.start - 0.4) / (p.c9Hit - ctx.scene.start - 0.4)); K.neutron(stage, lerp(60, NUC[0].x - 10, u), NUC[0].y, a0); }
  for (const n of TREE) {
    if (n.g === 0) continue;
    const parent = TREE_BY_I.get(n.from), t0 = (parent.g === 0 ? p.c9Out : fissionTime(parent, p)) + 0.1, t1 = fissionTime(n, p);
    if (t < t0 || t >= t1) continue;
    const u = (t - t0) / (t1 - t0), A = NUC[n.from], B = NUC[n.i];
    K.neutron(stage, lerp(A.x, B.x, u), lerp(A.y, B.y, u), a0, 6.5);
  }
  // 계기: 쪼개짐 수(로그 자 10⁰~10²⁴) · 경과 시간(0~1,000 ns) — 단계 g 하나가 둘을 함께 움직인다
  const g = genNow(t, p), aG = a0 * step(t, p.c10 - 0.3, 0.5);
  if (aG > 0.01) withAlpha(c, aG, () => {
    rect(c, 70, 1080, 900, 160, 14, rgba('#141416', 0.88), rgba(PAL.border, 0.9), 2);
    const x0 = 290, x1 = 900, Xc = v => K.logX(v, 0, 24, x0, x1), Xt = ns => x0 + ns / 1000 * (x1 - x0);
    stage.text('쪼개짐 수', 100, 1118, {size: 24, weight: 500, color: PAL.muted});
    line(c, [[x0, 1118], [x1, 1118]], PAL.muted, 2);
    for (const e of [0, 6, 12, 18, 24]) { line(c, [[Xc(10 ** e), 1111], [Xc(10 ** e), 1125]], PAL.muted, 2); stage.text(e === 0 ? '1' : '10' + K.sup(e), Xc(10 ** e), 1146, {size: 24, weight: 500, color: PAL.muted, align: 'center'}); }
    const gg = Math.max(0, g);
    rect(c, x0, 1110, Xc(2 ** gg) - x0, 16, 4, PAL.warm);
    stage.text('경과 시간', 100, 1192, {size: 24, weight: 500, color: PAL.muted});
    line(c, [[x0, 1196], [x1, 1196]], PAL.muted, 2);
    for (const ns of [0, 500, 1000]) { if (!ns) { line(c, [[Xt(0), 1189], [Xt(0), 1203]], PAL.muted, 2); continue; } line(c, [[Xt(ns), 1189], [Xt(ns), 1203]], PAL.muted, 2); stage.text(ns === 1000 ? '1,000 ns' : String(ns), Xt(ns), 1224, {size: 24, weight: 500, color: PAL.muted, align: ns === 1000 ? 'right' : 'center'}); }
    stage.text('(1,000 ns = 100만분의 1초)', 100, 1224, {size: 24, weight: 500, color: PAL.muted});
    rect(c, x0, 1189, Xt(gg * Mdl.GEN_NS) - x0, 14, 4, PAL.cool);
  });
  // 큰 숫자: 단계와 쪼개짐 수
  const gi = Math.floor(Math.max(0, g));
  K.bigNumber(stage, g < 0 ? '' : gi <= 10 ? `${gi}단계 · ${K.fmt(2 ** gi)}개` : `${gi}단계 · 약 10${K.sup(Math.floor(gi * Math.log10(2)))}개`, 540, 1046, {size: 44, alpha: aG, color: PAL.warmHi});
  // 키커: 모형과 정직한 시간 배율(계산값)
  const slowA = koTimes(Mdl.slowdown(p.genDt)), slowB = koTimes(Mdl.slowdown((p.fast1 - p.fast0) / (Mdl.GENS - 6)));
  K.headList(stage, t, [[ctx.scene.start, '모형: 단계마다 두 배 · 도식', '중성자가 원자핵을 쪼갠다'], [p.c10 - 0.2, `모형: 단계마다 두 배 · 실제 한 단계 약 1억분의 1초 → ${slowA} 배 느리게`, '연쇄반응'], [p.fast0 - 0.2, `실제 한 단계 약 1억분의 1초 → 여기서는 ${slowB} 배 느리게`, '여든 단계에 100만분의 1초 안팎']]);
  K.captionBand(c);
}

// =====================================================================================================
// critical — 개념 모형: 같은 규칙의 공 둘. 단계마다 쪼개짐 수가 줄어드는가(작은 공), 늘어나는가(큰 공). 수치 없음.
// =====================================================================================================
const CR = (() => {
  const rS = 92, rL = rS * Mdl.CRIT.rL / Mdl.CRIT.rS;     // 화면 반지름 비 = 모형의 R/λ 비(같은 물질 = 같은 λ)
  return {S: {x: 245, y: 720, R: rS, Rl: Mdl.CRIT.rS, k: Mdl.CRIT.kS}, L: {x: 680, y: 720, R: rL, Rl: Mdl.CRIT.rL, k: Mdl.CRIT.kL}};
})();
/** 한 단계에 그릴 중성자 길(결정적): 공 속 3D 출발점·방향·거리 → 화면 2D. hit = 공 안에서 멈춤(쪼갬). */
function tracks(ball, gen, n) {
  const r = Mdl.rng(1000 * gen + Math.round(ball.R)), out = [], lam = 1 / ball.Rl;   // 단위: 공의 반지름
  for (let i = 0; i < n; i++) {
    let x, y, z; do { x = 2 * r() - 1; y = 2 * r() - 1; z = 2 * r() - 1; } while (x * x + y * y + z * z > 1);
    const u = 2 * r() - 1, ph = 2 * Math.PI * r(), s = Math.sqrt(1 - u * u), dx = s * Math.cos(ph), dy = s * Math.sin(ph), dz = u;
    const b = x * dx + y * dy + z * dz, cc = x * x + y * y + z * z - 1, exit = -b + Math.sqrt(b * b - cc), d = -Math.log(1 - r()) * lam;
    const hit = d < exit, L = hit ? d : exit + 0.5;
    out.push({x0: x, y0: y, x1: x + dx * L, y1: y + dy * L, hit});
  }
  return out;
}
function ballRun(stage, t, ball, t0, nGen, a) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => { circle(c, ball.x + 6, ball.y + 10, ball.R, 'rgba(0,0,0,0.35)'); circle(c, ball.x, ball.y, ball.R, '#2A2A2F'); ring(c, ball.x, ball.y, ball.R, rgba(PAL.border, 1), 2); });
  // 단계 g: 기댓값 k^g 에 비례하는 수의 길을 그린다(그림용 배수 10, 위 한도 40)
  const g = Math.floor((t - t0) / Mdl_KGEN);
  if (t < t0) return;
  for (let gg = Math.max(0, g - 1); gg <= g && gg < nGen; gg++) {
    const n = Math.max(1, Math.min(40, Math.round(10 * ball.k ** gg))), u = clamp((t - t0 - gg * Mdl_KGEN) / (Mdl_KGEN * 0.8));
    const fade = gg < g ? 1 - clamp((t - t0 - (gg + 1) * Mdl_KGEN) / 0.4) : 1;
    for (const tr of tracks(ball, gg, n)) {
      const X = v => ball.x + v * ball.R, Y = v => ball.y + v * ball.R;
      const hx = lerp(tr.x0, tr.x1, u), hy = lerp(tr.y0, tr.y1, u);
      withAlpha(c, a * fade * 0.5, () => line(c, [[X(tr.x0), Y(tr.y0)], [X(hx), Y(hy)]], PAL.cool, 1.5));
      if (u < 1) K.neutron(stage, X(hx), Y(hy), a * fade, 4.5);
      else if (tr.hit) K.flash(stage, X(tr.x1), Y(tr.y1), 22, (t - t0 - gg * Mdl_KGEN - Mdl_KGEN * 0.8) / 0.4, a * fade);
    }
  }
}
const Mdl_KGEN = 0.95;
function seriesGauge(stage, t, ball, t0, nGen, a, label) {
  if (a <= 0.01) return;
  const c = stage.ctx, w = 300, x0 = ball.x - w / 2, base = 1150, hMax = 120, bw = w / nGen - 8, g = (t - t0) / Mdl_KGEN;
  withAlpha(c, a, () => {
    line(c, [[x0 - 6, base], [x0 + w, base]], PAL.muted, 2);
    for (let k = 0; k < nGen; k++) {
      const v = ball.k ** k, h = Math.min(hMax, 40 * v), q = clamp(g - k + 1);
      if (q > 0) rect(c, x0 + k * (bw + 8), base - h * q, bw, h * q, 3, ball.k > 1 ? PAL.warm : PAL.coolHi);
    }
    stage.text(label, ball.x, base + 30, {size: 24, weight: 700, color: ball.k > 1 ? PAL.warmHi : PAL.coolHi, align: 'center'});
  });
}
function critical(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, aS = K.fadeIn(t, ctx.scene.start, 0.5), aL = K.fadeIn(t, p.k13 - 0.6, 0.6);
  const nG = 6, tS = p.k12Small, tL = p.k13 - 0.2;
  ballRun(stage, t, CR.S, tS, nG, aS);
  ballRun(stage, t, CR.L, tL, nG, aL);
  withAlpha(c, (1 - aL) * aS * 0.5, () => ring(c, CR.L.x, CR.L.y, CR.L.R, rgba(PAL.border, 1), 2));
  seriesGauge(stage, t, CR.S, tS, nG, aS * step(t, tS + 0.4, 0.4), '단계마다 쪼개짐 수 ↓ 잦아듦');
  seriesGauge(stage, t, CR.L, tL, nG, aL * step(t, tL + 0.4, 0.4), '단계마다 쪼개짐 수 ↑ 이어짐');
  K.headList(stage, t, [[ctx.scene.start, '개념 모형 · 실제 값은 모양·밀도에 따라 다름', '덩어리가 작으면'], [p.k13 - 0.2, '개념 모형 · 실제 값은 모양·밀도에 따라 다름', '임계질량']]);
  K.captionBand(c);
}

// =====================================================================================================
// hiroshima — s14 같은 격자(칸 하나 = TNT 1톤)가 다시 찬다, 0.7 g · 1원 동전. s15 격자는 천천히 어두워지고 추산 한 줄만.
// =====================================================================================================
function hiroshima(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  const q = easeOut((t - p.h14Tnt) / 1.6), a15 = step(t, p.h15 - 0.3, 0.7);
  const dim = clamp((t - p.h15) / (p.h15End - p.h15)) * 0.85;
  K.energyGrid(stage, q * GRID_N, {alpha: a0, front: 6, dim: Math.min(0.5, dim * 2)});
  // s15: 위에서 아래로 천천히 어두워진다(조용한 쉼 — 문장의 길이에 맞춰)
  const dd = clamp((t - p.h15 + 0.3) / (p.h15End - p.h15 + 0.6));
  if (dd > 0) withAlpha(c, 0.75, () => rect(c, K.GR.x - 3, K.GR.y - 3, K.GR.w + 6, (K.GR.h + 6) * dd, 0, '#0E0E10'));
  massRow(stage, 1 - q, a0 * (1 - a15));
  tntRow(stage, q * Mdl.HIRO.tonnes, a0 * (1 - a15));
  K.headList(stage, t, [[ctx.scene.start, '히로시마 원자폭탄 기준 · 약 15 kt(추정 13~16)', '0.7그램 = 화약 1만 5천 톤'], [p.h15 - 0.2, '', '1945년 말까지 · 추산 15만~24만 6천']]);
  K.captionBand(c);
}

// =====================================================================================================
// fusion — s16 중수소 + 삼중수소 → 헬륨 + 중성자, s17 같은 무게당 네 배 · 밀어냄과 1억 도, s18 핵분열 → 열·압력 → 핵융합(도식)
// =====================================================================================================
const R2 = K.nucR(2, 30), R3 = K.nucR(3, 30), R4 = K.nucR(4, 30);
function fuseAt(stage, t, cx0, cy0, tJoin, a, o = {}) {
  // 두 원자핵이 다가와 tJoin 에 합쳐짐. o.bounce: 합쳐지지 않고 튕겨 나감(한색 잔상)
  const c = stage.ctx, gap = o.gap ?? 260;
  if (o.bounce) {
    const u = clamp((t - o.t0) / (tJoin - o.t0)), d = u < 0.6 ? lerp(gap, 70, easeOut(u / 0.6)) : lerp(70, gap, easeInOut((u - 0.6) / 0.4));
    withAlpha(c, a, () => { K.nucleus(stage, cx0 - d, cy0, R2, 1, 1, {seed: 2}); K.nucleus(stage, cx0 + d, cy0, R3, 1, 2, {seed: 3}); });
    withAlpha(c, a * 0.5, () => { line(c, [[cx0 - gap, cy0 + 70], [cx0 - 70, cy0 + 70]], PAL.coolHi, 2, {dash: [6, 6]}); line(c, [[cx0 + 70, cy0 + 70], [cx0 + gap, cy0 + 70]], PAL.coolHi, 2, {dash: [6, 6]}); });
    return;
  }
  const t0 = o.t0 ?? tJoin - 1.2;
  if (t < tJoin) {
    const u = easeInOut(clamp((t - t0) / (tJoin - t0))), d = lerp(gap, R2 * 0.6, u);
    withAlpha(c, a, () => { K.nucleus(stage, cx0 - d, cy0, R2, 1, 1, {seed: 2}); K.nucleus(stage, cx0 + d, cy0, R3, 1, 2, {seed: 3}); });
  } else {
    withAlpha(c, a, () => K.nucleus(stage, cx0, cy0, R4, 2, 2, {seed: 4}));
    const u = (t - tJoin) / 1.4; if (u < 1) K.neutron(stage, cx0 + 60 + 420 * u, cy0 - 140 * u, a * (1 - u * u), 8);
    K.flash(stage, cx0, cy0, 110, (t - tJoin) / 0.7, a);
  }
}
function fusion(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  const a16 = a0 * (1 - step(t, p.f17 - 0.2, 0.5)), a17 = K.win(t, p.f17 - 0.2, p.f18 - 0.3, 0.5), a18 = step(t, p.f18 - 0.3, 0.5);
  // s16
  if (a16 > 0.01) {
    const tj = p.f16Join + 0.5;
    fuseAt(stage, t, 540, 780, tj, a16, {t0: p.f16Light - 0.3});
    K.tagBox(stage, '중수소', 540 - 200, 930, {alpha: a16 * (1 - step(t, tj, 0.3))});
    K.tagBox(stage, '삼중수소', 540 + 200, 930, {alpha: a16 * (1 - step(t, tj, 0.3))});
    K.tagBox(stage, '헬륨', 540, 930, {alpha: a16 * step(t, p.f16He - 0.1, 0.4)});
    K.note(stage, '도식', 540, 1150, {alpha: a16});
  }
  // s17: 같은 무게당 에너지(핵분열 1 : 핵융합 약 4.2) → 밀어냄과 온도
  if (a17 > 0.01) {
    const bw = 170, q4 = ease(t, p.f17Four - 0.2, 0.8);
    withAlpha(c, a17, () => {
      stage.text('핵분열', 110, 500, {size: 26, weight: 700, color: PAL.coolHi});
      rect(c, 230, 482, bw, 36, 5, PAL.cool);
      stage.text('핵융합', 110, 560, {size: 26, weight: 700, color: PAL.warmHi});
      stage.text('같은 무게당 · 중수소·삼중수소 핵융합 기준', 920, 610, {size: 24, weight: 500, color: PAL.muted, align: 'right'});
    });
    if (q4 > 0) ((cc) => { cc.save(); cc.globalAlpha *= a17; rect(cc, 230, 542, bw * lerp(1, Mdl.RATIO_FUSION_FISSION, q4), 36, 5, PAL.warm); cc.restore(); })(c);
    // 온도 자(로그, 100만 ~ 10억 도) — 손잡이가 오르면 세게 부딪혀 합쳐짐
    const hot = ease(t, p.f17Hot - 0.3, 1.0), T = 10 ** lerp(6.5, 8, hot), x0 = 230, x1 = 900, X = v => K.logX(v, 6, 9, x0, x1);
    withAlpha(c, a17, () => {
      stage.text('온도', 110, 1130, {size: 26, weight: 700, color: PAL.muted});
      line(c, [[x0, 1130], [x1, 1130]], PAL.muted, 2);
      for (const [e, s] of [[6, '100만 도'], [7, '1천만 도'], [8, '1억 도'], [9, '10억 도']]) { line(c, [[X(10 ** e), 1123], [X(10 ** e), 1137]], PAL.muted, 2); stage.text(s, X(10 ** e), 1162, {size: 24, weight: 500, color: PAL.muted, align: 'center'}); }
      rect(c, x0, 1122, X(T) - x0, 16, 4, PAL.warm);
    });
    const tb0 = p.f17Push - 0.2, tb1 = p.f17Hot - 0.3, tj = p.f17Hot + 0.8;
    if (t < tb1) fuseAt(stage, t, 540, 830, tb1, a17, {bounce: true, t0: tb0, gap: 230});
    else fuseAt(stage, t, 540, 830, tj, a17, {t0: tb1, gap: 230});
    K.note(stage, '서로 밀어냄', 540, 960, {alpha: a17 * K.win(t, p.f17Push, tb1 + 0.2), color: PAL.coolHi, size: 26});
  }
  // s18: 블록 둘 — 핵분열 → 열·압력 → 핵융합 (도식, 장치의 모양이 아님)
  if (a18 > 0.01) {
    const L = [130, 620, 300, 260], R = [650, 620, 300, 260], on1 = step(t, p.f18First, 0.4), on2 = step(t, p.f18Fuse, 0.4);
    withAlpha(c, a18, () => {
      for (const [b, on, s] of [[L, on1, '핵분열'], [R, on2, '핵융합']]) {
        rect(c, b[0], b[1], b[2], b[3], 18, rgba('#26262B', 0.95), rgba(on > 0.5 ? PAL.warm : PAL.border, 1), 3);
        stage.text(s, b[0] + b[2] / 2, b[1] + b[3] + 40, {role: 'display', weight: 700, size: 36, color: on > 0.5 ? PAL.warmHi : PAL.ink, align: 'center'});
      }
      stage.text('열 · 압력', 540, 690, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', alpha: step(t, p.f18Heat, 0.4)});
    });
    // 블록 안: 왼쪽은 우라늄이 갈라짐, 오른쪽은 가벼운 핵이 합쳐짐
    withAlpha(c, a18, () => {
      if (t < p.f18First + 0.2) K.nucleus(stage, L[0] + 150, L[1] + 130, 70, 92, 143);
      else { const s = easeOut((t - p.f18First - 0.2) / 0.8); K.nucleus(stage, L[0] + 150 - 60 * s, L[1] + 130, 56, 56, 85, {seed: 141}); K.nucleus(stage, L[0] + 150 + 60 * s, L[1] + 130, 48, 36, 56, {seed: 92}); }
    });
    K.flash(stage, L[0] + 150, L[1] + 130, 100, (t - p.f18First - 0.2) / 0.7, a18);
    const e = ease(t, p.f18Heat, 0.7);
    if (e > 0) K.energyArrow(stage, [L[0] + L[2] + 10, 750], [lerp(L[0] + L[2] + 10, R[0] - 10, e), 750], 10, a18);
    fuseAt(stage, t, R[0] + 150, R[1] + 130, p.f18Fuse + 0.3, a18, {t0: p.f18Heat + 0.3, gap: 90});
    K.note(stage, '도식 · 장치의 모양이 아님', 540, 1000, {alpha: a18});
  }
  K.headList(stage, t, [[ctx.scene.start, '수소폭탄 · 도식', '가벼운 원자핵을 합친다'], [p.f17 - 0.2, '핵융합', '약 네 배, 대신 1억 도'], [p.f18 - 0.2, '수소폭탄 · 도식', '핵분열이 핵융합을 일으킨다']]);
  K.captionBand(c);
}

// =====================================================================================================
// yields — s19 같은 격자를 '칸 하나 = 히로시마 1'로 다시 씀: 1 → 693(1952) → 3,333(1961). s20 연표 1945 → 1963.
// =====================================================================================================
const YC = 10, YW = Mdl.YGRID.cols * YC, YH = Mdl.YGRID.rows * YC, YX = 930 - YW, YY = 1230 - YH;   // 700 × 480, 왼쪽 여백에 이름표
function yields(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.4);
  const shrink = ease(t, ctx.scene.start, 1.2);           // 히로시마 격자 전체가 칸 하나로 줄어든다
  const [m1, m2] = Mdl.TESTS.map(o => o.x);
  const n = shrink < 1 ? 1 : 1 + (m1 - 1) * easeOut((t - p.y19x700 + 0.2) / 1.2) + (m2 - m1) * easeOut((t - p.y19x3000 + 0.2) / 1.4);
  const a20 = step(t, p.y20 - 0.2, 0.6), gA = 1 - 0.7 * a20;
  if (shrink < 1) {
    // 큰 격자(히로시마 15,000 t)가 왼쪽 아래 칸 하나 크기로
    const s = lerp(1, YC / K.GR.w, shrink), w = K.GR.w * s, h = K.GR.h * s, x = lerp(K.GR.x, YX, shrink), y = lerp(K.GR.y, YY + YH - h, shrink);
    K.energyGrid(stage, GRID_N, {alpha: a0, x, y, cell: K.GR.cell * s, every: shrink > 0.5 ? 1e9 : 10});
  }
  if (shrink > 0.6) K.energyGrid(stage, n, {dims: Mdl.YGRID, cell: YC, x: YX, y: YY, alpha: smooth((shrink - 0.6) / 0.4) * gA, front: 2, every: 10});
  // 앞 단계의 범위(한색 잔상): 1952 의 칸 수 경계
  const full1 = Math.floor(m1 / Mdl.YGRID.cols), y1 = YY + YH - full1 * YC;
  withAlpha(c, gA * step(t, p.y19x3000, 0.4), () => line(c, [[YX, y1], [YX + YW, y1]], PAL.coolHi, 2, {dash: [8, 6]}));
  K.note(stage, '히로시마 = 1', YX - 14, YY + YH - 6, {align: 'right', alpha: gA * step(t, ctx.scene.start + 0.8, 0.4), color: PAL.warmHi, size: 28});
  K.note(stage, '1952', YX - 14, y1, {align: 'right', alpha: gA * step(t, p.y19x700, 0.4), color: PAL.coolHi, size: 28});
  const full2 = Math.ceil(m2 / Mdl.YGRID.cols), y2 = YY + YH - full2 * YC;
  K.note(stage, '1961', YX - 14, y2, {align: 'right', alpha: gA * step(t, p.y19x3000, 0.4), color: PAL.warmHi, size: 28});
  // s20 연표(1945 → 1963) — 표식이 해를 따라 간다
  if (a20 > 0.01) {
    const x0 = 140, x1 = 900, Y = 900, X = yr => x0 + (yr - 1945) / (1963 - 1945) * (x1 - x0);
    const yr = lerp(1952, 1963, ease(t, p.y20Fall, p.y20Year + 0.3 - p.y20Fall));
    withAlpha(c, a20, () => {
      rect(c, 80, 830, 920, 140, 14, rgba('#141416', 0.9), rgba(PAL.border, 0.9), 2);
      line(c, [[x0, Y], [x1, Y]], PAL.muted, 3);
      for (const y of [1945, 1952, 1961, 1963]) { line(c, [[X(y), Y - 8], [X(y), Y + 8]], PAL.muted, 2); stage.text(String(y), X(y), Y + 36, {size: 24, weight: 500, color: y === 1963 ? PAL.ink : PAL.muted, align: 'center'}); }
      rect(c, x0, Y - 5, X(yr) - x0, 10, 4, PAL.coolHi);
      circle(c, X(yr), Y, 10, PAL.ink);
    });
  }
  K.headList(stage, t, [[ctx.scene.start, '수소폭탄 시험 · 칸 하나 = 히로시마 1', '1952 · 1961'], [p.y20 - 0.2, '대기권·우주·수중', '1963 부분적 핵실험 금지 조약']]);
  K.captionBand(c);
}

// =====================================================================================================
// close — 같은 무대(질량 줄 + 격자): 질량이 줄며 에너지가 찬다. 결론 두 줄 + 끝 한 줄.
// =====================================================================================================
function closeScene(stage, t, sp, ctx) {
  const p = plan(ctx.tl), c = stage.ctx, a0 = K.fadeIn(t, ctx.scene.start, 0.5);
  const q = easeInOut((t - p.z21Tight) / Math.max(1.5, p.z21E - p.z21Tight + 0.8));
  K.energyGrid(stage, q * GRID_N, {alpha: a0, front: 6});
  massRow(stage, 1 - q, a0, false);
  tntRow(stage, q * Mdl.HIRO.tonnes, a0);
  K.closing(stage, K.fadeIn(t, p.z21 + 0.1, 0.6), K.fadeIn(t, p.z21 + 0.7, 0.5));
  K.captionBand(c);
}

export const scenes = {hook, origin, essence, chain, critical, hiroshima, fusion, yields, close: closeScene};
