// 97 양자 도약 — 장면 공통 부품(2D). 글자·띠·머리글·포스터·맺음·계기 틀·칩은 95번 episodes/geminids/kit.mjs 에서 가져와 팔레트와 글만 바꿨다(API 그대로).
// 그 아래 '이 편의 그림'(핵·전자 알갱이·궤도 선·전자 구름·빛의 파동·에너지 사다리·스펙트럼 띠·방전관)은 모든 장면에서 생김새가 같아야 하는 것들이다.
// 글자 자리의 빛 지도는 unlitRect 로 끄고, 띠는 투명해지는 그라디언트로 그린다. 글자는 모두 y 280 아래(2026-12-08 사용자: "…너무 위로 올라가있어").
// 이 파일은 제작 세션이 썼다(PLAN.md 2절). 작업자는 고치지 않는다 — 모자란 것이 있으면 자기 파일에 두고 보고한다.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, ensureGain, progressBar, rng,
} from '../../pipeline/render/index.mjs';
import * as M from './model.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#1E1E22',
  warm: '#FF7A22', warmHi: '#F5A066',          // 난색 = 빛·에너지(주제어, 에너지 차이의 화살표, 큰 숫자)
  cool: '#5BA8F0', coolHi: '#A9D2FA',          // 한색 = 전자(보어의 전자 알갱이, 전자 구름, 사다리의 막대)
  coolLo: '#3B6FA6',                            // 전자 알갱이의 그늘 쪽
  nuc: '#E9DFCF', nucLo: '#8C8780',            // 핵(무광, 무채색)
  line: '#E9DFCF',                              // 궤도 선·사다리 선·눈금의 무광 선
  grey: '#6C6A66',
  glass: '#2B2D33', glassEdge: '#9AA0A8',      // 방전관의 유리(무광)
  metal: '#8C8780', metalLo: '#57534E',        // 전극(무광)
};
export const CORE = c => mix(c, '#FFFFFF', 0.5);                 // 빛나는 것의 밝은 심
export const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};  // 그림 위 글자의 그림자
export const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
export const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
export const win = (t, t0, t1, d = 0.4) => fadeIn(t, t0, d) * fadeOut(t, t1, d);   // t0 에 나타나 t1 에 사라짐

/** 글자·계기 자리의 빛 지도를 끈다(흰 글자가 HDR 판에서 번쩍이지 않게). lit() 뒤에 부른다. */
export function unlitRect(stage, x, y, w, h, a = 1) {
  const g = ensureGain(stage), gc = g.ctx;
  if (a <= 0 || !g.dirty) return;
  const m = stage.ctx.getTransform();   // 장면이 변환(확대·이동) 아래에서 그려도 빛 지도의 같은 자리를 끈다(lit() 과 같은 방식)
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f); gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.fillRect(x, y, w, h); gc.restore();
}
/** stage.text + 그 자리의 빛 지도 끄기. */
export function uText(stage, s, x, y, o = {}) {
  const size = o.size || 28, w = stage.measure(s, o) + 20, al = o.align || 'left';
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x - 10;
  if ((o.alpha ?? 1) > 0) unlitRect(stage, x0, y - size * 0.8, w, size * 1.4, 1);
  return stage.text(s, x, y, o);
}
export const label = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so, ...o});
export const note = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so, ...o});

/** 이름표 + 지시선: 대상 (ax, ay) 에서 글자 자리 (lx, ly) 로. 점은 대상 쪽. a = 투명도. */
export function tag(stage, s, ax, ay, lx, ly, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, col = o.color || PAL.ink, al = o.align || (lx >= ax ? 'left' : 'right'), size = o.size || 30;
  const tx = al === 'left' ? lx + 10 : al === 'right' ? lx - 10 : lx;
  withAlpha(c, a, () => {
    line(c, [[ax, ay], [lx, ly]], rgba(col, 0.75), 2);
    circle(c, ax, ay, 4.5, col);
    uText(stage, s, tx, ly, {size, weight: 700, color: col, align: al, ...so});
    if (o.sub) uText(stage, o.sub, tx, ly + size * 1.15, {size: Math.max(24, size - 5), weight: 500, color: PAL.muted, align: al, ...so});
  });
}

/** 세계의 자: 폭 w px 의 가로 자와 그 아래 글. (x, y) = 왼쪽 끝. */
export function scaleBar(stage, x, y, w, text, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, col = o.color || PAL.ink;
  withAlpha(c, a, () => {
    line(c, [[x, y - 8], [x, y], [x + w, y], [x + w, y - 8]], col, 3);
    uText(stage, text, x + w / 2, y + 26, {size: o.size || 28, weight: 700, color: col, align: 'center', ...so});
  });
}

/** 큰 숫자 하나(장면의 '큰 숫자'). */
export function bigNumber(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    uText(stage, s, x, y, {role: 'display', weight: 700, size: o.size || 76, color: o.color || PAL.warmHi, align: o.align || 'center', ...so});
    if (o.sub) uText(stage, o.sub, x, y + (o.size || 76) * 0.78, {size: 30, weight: 500, color: PAL.muted, align: o.align || 'center', ...so});
  });
}

// ---------------------------------------------------------------------------------------------------
// 띠(투명해지는 그라디언트 — 바탕에 밝기 기울기가 있어 단색 사각형은 경계가 드러난다)
// ---------------------------------------------------------------------------------------------------
export function captionBand(c) {
  const g = c.createLinearGradient(0, 1236, 0, 1920);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.2, 'rgba(8,8,10,0.46)'); g.addColorStop(0.45, 'rgba(8,8,10,0.42)'); g.addColorStop(0.7, 'rgba(8,8,10,0.2)'); g.addColorStop(1, 'rgba(8,8,10,0.2)');   // 위쪽은 137 px 에 걸쳐 천천히 짙어진다 — 밝은 그림 위에서 띠의 경계가 드러나지 않게
  c.fillStyle = g; c.fillRect(0, 1236, W, 684);
}
export function topBand(c) {   // 머리글(y 282~390) 뒤의 옅은 띠 — 위쪽 280 px 은 비워 둔다(2026-12-08)
  const y0 = TOP.band[0], y1 = TOP.band[1], g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.22, 'rgba(8,8,10,0.42)'); g.addColorStop(0.8, 'rgba(8,8,10,0.42)'); g.addColorStop(1, 'rgba(8,8,10,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}
/** 가운데가 진한 가로 띠(포스터·결론 글 뒤). */
export function midBand(c, y0, y1, k = 0.6) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.18, `rgba(9,9,11,${k})`); g.addColorStop(0.85, `rgba(9,9,11,${k})`); g.addColorStop(1, 'rgba(9,9,11,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}

// ---------------------------------------------------------------------------------------------------
// 머리글: 키커(y 295) + 제목(y 362). L = [[시각, 키커, 제목], …] 을 시각에 따라 바꿔 보인다.
// 2026-12-08 사용자(인스타에 올라간 80 별자리를 보고): "…너무 위로 올라가있어" — 인스타 릴스의 위 버튼 줄(y ≈ 250 까지)·피드의 계정 줄과 겹치고
// 프로필 격자에서는 y 240 위가 잘린다. 그래서 글자는 모두 y 280 아래에서 시작한다(그 전: 키커 146, 제목 228). 무대는 처음부터 머리글 아래(y ≈ 430) ~ 자막 위(y 1240)에 짠다.
// ---------------------------------------------------------------------------------------------------
export const TOP = {kicker: 295, rule: 321, title: 362, band: [258, 412]};
export function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, TOP.band[0], W, TOP.band[1] - TOP.band[0], 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, TOP.kicker, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, TOP.rule], [575, TOP.rule]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, TOP.title, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
export function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}

// ---------------------------------------------------------------------------------------------------
// 포스터(0초 = 썸네일): 흰 물음 두 줄 위, 주제어(양자 도약)가 가장 크게(물음 58 px · 주제어 124 px). 답은 쓰지 않는다.
// q = 0 포스터 → 1 머리글 자리로 줄어들며 사라짐(첫 문장이 끝날 무렵).
// 물음의 첫 줄부터 y 280 아래(첫 줄 글자 위 끝 ≈ 262 − 그림자 제외 실제 글자 위 끝 ≈ 266 → qy 를 고치려면 validate 의 위쪽 글자 행을 본다).
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['궤도가 없다면,', '도약도 없는 걸까?'], head: '궤도가 없다면, 도약도 없는 걸까?', a: '양자 도약', qy: 309, ay: 506, QS: 58, AS: 124};
export function posterTitle(stage, q, bandK = 0.5) {
  const c = stage.ctx, yTop = POSTER.qy - 70, yBot = POSTER.ay + POSTER.AS * 0.45 + 24;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, bandK));
  // 두 줄은 줄 간격을 그대로 둔 채 사라진다(q 0.05~0.45). 이 편의 hook 은 첫 문장 뒤 1초 만에 끝나므로, 물음을 한 줄 머리글로 잇지 않는다
  // (이으면 0.25초만 비쳤다가 사라진다 — 작업자 A 의 5.86초 정지화면). 다음 장면(bohr)의 머리글이 바로 들어온다. POSTER.oneLine = true 면 예전처럼 잇는다.
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), aOne = POSTER.oneLine ? smooth((q - 0.4) / 0.3) : 0;
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aOne > 0.01 && q < 1) withAlpha(c, aOne, () => stage.text(POSTER.head || POSTER.q.join(' '), 540, TOP.title, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
  const sa = lerp(POSTER.AS, 60, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title + 40, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.02 * sa}));
}
/** 포스터가 머리글로 줄어드는 구간 [시작, 끝] — 첫 문장이 끝난 직후. */
export const MORPH = tl => [tl.sentence('s01').end + 0.1, tl.sentence('s01').end + 0.9];

// ---------------------------------------------------------------------------------------------------
// 맺음: 결론 두 줄(둘째 줄 강조색) + 끝 한 줄. a = 나타나는 정도, aLine = 끝 한 줄의 정도.
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['도는 궤도는 없어도,', '양자 도약은 실제로 일어난다'];   // s17 과 같은 말
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, aLine = a, y0 = 232) {
  if (a <= 0.01) return;
  const c = stage.ctx, h = 290;
  unlitRect(stage, 0, y0, W, h, 1);
  withAlpha(c, a, () => {
    midBand(c, y0, y0 + h, 0.8);
    CLOSING.forEach((s, i) => stage.text(s, 540, y0 + 76 + i * 76, {role: 'display', weight: 700, size: 58, color: i >= 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
    stage.text(END_LINE, 540, y0 + 232, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
  });
}

// ---------------------------------------------------------------------------------------------------
// 계기 틀: 둥근 판 + 이름. 안쪽 그림은 부르는 쪽이 그린다. 돌려주는 값 = 안쪽 그릴 자리.
// ---------------------------------------------------------------------------------------------------
export function panel(stage, x, y, w, h, title = '', a = 1) {
  const c = stage.ctx;
  unlitRect(stage, x, y, w, h, a);
  withAlpha(c, a, () => {
    rect(c, x, y, w, h, 16, rgba('#141416', 0.82), rgba(PAL.border, 0.9), 2);
    if (title) stage.text(title, x + 24, y + 34, {size: 26, weight: 700, color: PAL.muted});
  });
  return {x0: x + 24, y0: y + (title ? 58 : 20), x1: x + w - 24, y1: y + h - 20};
}

// ---------------------------------------------------------------------------------------------------
// 시간 칩
// ---------------------------------------------------------------------------------------------------
/** 시간 칩: 지금 화면의 시간 배율을 말하는 작은 알약 모양 판(무광). (x, y) = 가운데. 글자 26 px. */
export function chip(stage, text, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01 || !text) return;
  const c = stage.ctx, size = o.size || 26, w = stage.measure(text, {size, weight: 700}) + 44, h = size + 22;
  unlitRect(stage, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, a);
  withAlpha(c, a, () => {
    rect(c, x - w / 2, y - h / 2, w, h, h / 2, rgba('#141416', 0.86), rgba(o.color || PAL.border, 0.95), 2);
    stage.text(text, x, y + 1, {size, weight: 700, color: o.ink || PAL.ink, align: 'center'});
  });
}

// ---------------------------------------------------------------------------------------------------
// 이 편의 그림 — 핵·전자 알갱이·궤도 선·전자 구름·빛의 파동·에너지 사다리·스펙트럼 띠·방전관.
// 빛나는 것(빛의 파동, 방전관의 빛, 스펙트럼 선, 원자의 불빛)만 lit(stage, c => …) 안에서 c 로 그린다. 전자·구름·핵·선·판·막대·글자는 무광(lit 밖).
// ---------------------------------------------------------------------------------------------------
const TAU = Math.PI * 2;
export const {A0, ATOM, LAD, STRIP, TUBE, LAMP, UV, RED} = M;

/** 무광 구(두 톤). 빛은 왼쪽 위에서. */
export function matteBall(c, x, y, r, hi, lo, a = 1) {
  if (a <= 0.01 || r <= 0) return;
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = lo; c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  c.beginPath(); c.arc(x - r * 0.22, y - r * 0.26, r * 0.9, 0, TAU); c.fillStyle = hi; c.fill();
  c.restore(); c.restore();
}
/** 핵(무광, 무채색 작은 공). 구름·궤도보다 나중에 그린다. */
export const nucleus = (c, a = 1, r = 5) => matteBall(c, ATOM.x, ATOM.y, r, PAL.nuc, PAL.nucLo, a);
/** 보어의 그림의 전자 알갱이(무광, 한색 공). */
export const electronBall = (c, x, y, a = 1, r = 8) => matteBall(c, x, y, r, PAL.cool, PAL.coolLo, a);
/** 보어의 궤도 선 하나(무광 가는 선). n = 1, 2, 3. dash = true 면 점선(사라지는 길). */
export function bohrRing(c, n, a = 1, dash = false, w = 2.5) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a); c.strokeStyle = PAL.line; c.lineWidth = w; if (dash) c.setLineDash([10, 12]);
  c.beginPath(); c.arc(ATOM.x, ATOM.y, M.ringR(n), 0, TAU); c.stroke(); c.restore();
}

/**
 * 전자 구름(무광 한색 점). w = M.weights(…) 가 돌려준 점마다의 짙기. a = 전체 투명도.
 * 점의 자리는 영상 내내 같다. 짙기만 바뀐다(전자가 도는 길은 없다). 핵은 따로 nucleus() 로 그린다.
 * o = {gain(짙기 배율, 기본 0.5), color, yMin, yMax(이 세로 범위 밖의 점은 그리지 않음 — 기본 426~1232, 스펙트럼 띠가 보일 때는 yMax 를 띠 위로)}
 */
const NB = 12, BUCK = Array.from({length: NB}, () => new Int32Array(M.NDOT)), BN = new Int32Array(NB);
export function drawCloud(stage, w, a = 1, o = {}) {
  if (a <= 0.01) return;
  const c = stage.ctx, k = o.gain ?? 0.5, n = M.NDOT, DX = M.DX, DZ = M.DZ, DR = M.DR;
  const zLo = (ATOM.y - (o.yMax ?? 1232)) / A0, zHi = (ATOM.y - (o.yMin ?? 426)) / A0;   // 무대 밖(머리글 위·자막 아래, 또는 스펙트럼 띠 위)의 점은 그리지 않는다
  BN.fill(0);
  for (let i = 0; i < n; i++) { const al = w[i] * k; if (al < 0.05 || DZ[i] < zLo || DZ[i] > zHi) continue; const b = al >= 1 ? NB - 1 : Math.floor(al * NB); BUCK[b][BN[b]++] = i; }
  c.save(); const base = c.globalAlpha * clamp(a); c.fillStyle = o.color || PAL.cool;
  for (let b = 0; b < NB; b++) {
    const m = BN[b]; if (!m) continue; const L = BUCK[b];
    c.globalAlpha = base * (b + 0.6) / NB;
    for (let j = 0; j < m; j++) { const i = L[j]; c.beginPath(); c.arc(ATOM.x + A0 * DX[i], ATOM.y - A0 * DZ[i], DR[i], 0, TAU); c.fill(); }   // 원을 한 경로에 많이 넣으면 매우 느리다
  }
  c.restore();
}

// ---- 빛의 파동(빛나는 것 — lit 안에서 부른다). 가로로 가는 가로파: 세로 변위 = amp · env(x) · cos(위상).
/** 들어오는 빛 묶음(오른쪽으로 감)의 세기 모양: 흡수 창 [t0, t1] 동안 핵에 닿는 부분만 0 이 아니다(핵에 닿으면 흡수되어 사라진다). */
export const envIn = (t, t0, t1) => x => { if (x > ATOM.x) return 0; const u = (t + (ATOM.x - x) / M.C_PX - t0) / (t1 - t0); return u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u); };
/** 나가는 빛 묶음(dir 쪽으로 감): 방출 창 [t0, t1] 에 핵을 떠난 부분. 세기는 그때 구름이 출렁이던 크기(sin θ)와 같다. */
export const envOut = (t, t0, t1, dir = 1) => x => { const d = dir * (x - ATOM.x); if (d < 0) return 0; const u = (t - d / M.C_PX - t0) / (t1 - t0); return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * M.smooth(u)); };
/**
 * 빛의 파동 한 가닥. o = {kind: 'uv'|'red', t, t0(핵의 자리에서 위상 0 인 시각), dir(+1 오른쪽), env(x → 0..1), x0, x1(그릴 범위), y, amp, color, a, w, phase0}
 * 색 선 + 밝은 심(굵기의 0.4). 번짐은 질감 층이 맡는다 — 후광을 따로 그리지 않는다.
 */
export function lightWave(c, o) {
  const {kind = 'uv', t, t0 = 0, dir = 1, env = () => 1, x0 = 0, x1 = W, y = ATOM.y, amp = 30, a = 1, w = 5, phase0 = 0} = o, col = o.color || (kind === 'red' ? RED : UV);
  if (a <= 0.01) return;
  const seg = []; let cur = null;
  for (let x = x0; x <= x1; x += 3) {
    const e = env(x);
    if (e < 0.02) { cur = null; continue; }
    if (!cur) { cur = []; seg.push(cur); }
    cur.push(x, y - amp * e * Math.cos(M.wavePhase(kind, x, t, t0, dir) + phase0), e);
  }
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [color, lw] of [[col, w], [CORE(col), w * 0.4]]) {
    c.strokeStyle = color; c.lineWidth = lw;
    for (const s of seg) {
      if (s.length < 6) continue;
      // 세기에 따라 투명도가 달라지게 짧게 끊어 긋는다
      for (let i = 0; i + 5 < s.length; i += 3) { c.globalAlpha = clamp(a) * clamp(0.25 + 0.75 * (s[i + 2] + s[i + 5]) / 2); c.beginPath(); c.moveTo(s[i], s[i + 1]); c.lineTo(s[i + 3], s[i + 4]); c.stroke(); }
    }
  }
  c.restore();
}

// ---- 에너지 사다리(계기 — 무광). 세로 1 eV = 44 px(M.LAD), 위가 높은 에너지.
/**
 * o = {a, pop: [p1, p2, p3](그 에너지 값에 있을 확률 0..1 — 한색 막대의 길이), levels: 3|6(4~6 은 가는 선), pulse: [k1, k2, k3](선 강조 0..1),
 *      arrows: [{from, to, q(0..1 그려진 정도), a(투명도), color, x}], gapText: {from, to, text, a, color}, ghost: [n…](막대 대신 빈 테두리로 표시할 값)}
 */
export function ladder(stage, o = {}) {
  const a = o.a ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, L = LAD, pop = o.pop || [0, 0, 0], pulse = o.pulse || [0, 0, 0], names = ['첫째', '둘째', '셋째'];
  unlitRect(stage, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, a);
  withAlpha(c, a, () => {
    rect(c, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, 16, rgba('#141416', 0.97), rgba(PAL.border, 0.9), 2);   // 거의 불투명 — 판 뒤를 지나는 빛의 파동과 3d 구름의 점이 비치지 않게
    stage.text('에너지', L.x0 + 22, L.y0 + 40, {size: 26, weight: 700, color: PAL.muted});
    line(c, [[L.x1 - 30, L.y0 + 46], [L.x1 - 30, L.y0 + 18]], PAL.muted, 2.5); line(c, [[L.x1 - 37, L.y0 + 27], [L.x1 - 30, L.y0 + 18], [L.x1 - 23, L.y0 + 27]], PAL.muted, 2.5);   // 위가 높다
    line(c, [[L.lx0, L.yZero], [L.lx1, L.yZero]], rgba(PAL.line, 0.3), 2, {dash: [6, 8], cap: 'butt'});
    for (let n = (o.levels || 3); n >= 1; n--) {
      const y = M.levelY(n), k = n <= 3 ? clamp(pulse[n - 1] || 0) : 0;
      line(c, [[L.lx0, y], [L.lx1, y]], rgba(PAL.line, n <= 3 ? 0.5 + 0.5 * k : 0.38), n <= 3 ? 2.5 + 3.5 * k : 1.6, {cap: 'butt'});
      if (n > 3) continue;
      const p = clamp(pop[n - 1] || 0);
      if (p > 0.004) { const bh = 12 + 8 * k * p; rect(c, L.lx0, y - bh / 2, Math.max(12, (L.lx1 - L.lx0) * p), bh, bh / 2, mix(PAL.cool, '#FFFFFF', 0.4 * k)); }   // 강조(pulse)는 막대에도 — 막대가 선을 덮어 선의 굵기만으로는 보이지 않았다
      stage.text(names[n - 1], L.labelX, y + 9, {size: 26, weight: 700, color: p > 0.5 || k > 0.3 ? PAL.ink : PAL.muted, align: 'right'});
    }
    for (const ar of o.arrows || []) {
      const q = clamp(ar.q ?? 1), aa = clamp(ar.a ?? 1); if (q <= 0.01 || aa <= 0.01) continue;
      const x = ar.x ?? L.ax, y0 = M.levelY(ar.from), y1 = lerp(y0, M.levelY(ar.to), q), col = ar.color || PAL.warm, sg = Math.sign(y1 - y0) || 1, hd = Math.min(13, Math.abs(y1 - y0) * 0.5);
      c.save(); c.globalAlpha *= aa;
      line(c, [[x, y0], [x, y1 - sg * hd * 0.6]], col, 4.5, {cap: 'butt'});
      c.beginPath(); c.moveTo(x, y1); c.lineTo(x - hd * 0.75, y1 - sg * hd); c.lineTo(x + hd * 0.75, y1 - sg * hd); c.closePath(); c.fillStyle = col; c.fill();
      c.restore();
    }
    const g = o.gapText;
    if (g && (g.a ?? 1) > 0.01) stage.text(g.text, (g.x ?? L.ax) - 16, (M.levelY(g.from) + M.levelY(g.to)) / 2 + 9, {size: 26, weight: 700, color: g.color || PAL.warmHi, align: 'right', alpha: g.a ?? 1});
  });
}

// ---- 스펙트럼 띠(판은 무광, 선은 빛나는 것). 400~720 nm 가 x 200~700(M.STRIP). 줄 k: 0 = 맨 아래.
/** 띠 한 줄. lines = [[nm, a(0..1)], …](선마다의 밝기), o = {a, lamp: 등 색(이름 왼쪽의 작은 등 — 빛나는 것), lampA} */
export function stripRow(stage, k, name, lines, o = {}) {
  const a = o.a ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, S = STRIP, y = M.stripY(k);
  withAlpha(c, a, () => {
    rect(c, S.x0 - 10, y, S.x1 - S.x0 + 20, S.h, 8, rgba('#0E0E10', 0.92), rgba(PAL.border, 0.9), 2);
    for (const nm of [400, 500, 600, 700]) line(c, [[M.nmX(nm), y + S.h - 7], [M.nmX(nm), y + S.h]], rgba(PAL.line, 0.45), 2, {cap: 'butt'});
  });
  lit(stage, cc => {
    cc.save(); cc.globalAlpha *= clamp(a);
    for (const [nm, la = 1, lw = 4] of lines) {
      if (la <= 0.01) continue; const x = M.nmX(nm), col = M.nmToRgb(nm);
      cc.globalAlpha = clamp(a) * clamp(la);
      cc.fillStyle = col; cc.fillRect(x - lw / 2, y + 5, lw, S.h - 14);
      cc.fillStyle = CORE(col); cc.fillRect(x - lw * 0.2, y + 7, lw * 0.4, S.h - 18);
    }
    if (o.lamp && (o.lampA ?? 1) > 0.01) {   // 이름 왼쪽의 작은 등(가로 알약 40×14 — 그 원소의 등이 내는 색)
      cc.globalAlpha = clamp(a) * clamp(o.lampA ?? 1);
      const lw = 40, lx = S.labelX - stage.measure(name, {size: 26, weight: 700}) - 14 - lw, ly = y + S.h / 2 - 7, r = 7;
      cc.beginPath(); cc.moveTo(lx + r, ly); cc.arcTo(lx + lw, ly, lx + lw, ly + 14, r); cc.arcTo(lx + lw, ly + 14, lx, ly + 14, r); cc.arcTo(lx, ly + 14, lx, ly, r); cc.arcTo(lx, ly, lx + lw, ly, r); cc.closePath();
      cc.fillStyle = o.lamp; cc.fill();
      cc.fillStyle = CORE(o.lamp); cc.fillRect(lx + 8, ly + 5, lw - 16, 4);
    }
    cc.restore();
  });
  uText(stage, name, S.labelX, y + 31, {size: 26, weight: 700, color: PAL.ink, align: 'right', alpha: a, ...so});
}
/** 띠의 눈금 글(맨 아랫줄 아래 한 번): 400 · 500 · 600 · 700 nm. */
export function stripAxis(stage, a = 1) {
  if (a <= 0.01) return;
  for (const nm of [400, 500, 600, 700]) uText(stage, nm === 700 ? '700 nm' : String(nm), M.nmX(nm) + (nm === 700 ? 22 : 0), STRIP.tickY, {size: 24, weight: 500, color: PAL.muted, align: 'center', alpha: a});
}
/** 계산값 표식(무광 난색 세모 — 보어의 식으로 계산한 파장의 자리). 꼭짓점이 (x, y) 를 가리킨다. */
export function calcMark(c, x, y, a = 1) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 9, y - 16); c.lineTo(x + 9, y - 16); c.closePath(); c.fillStyle = PAL.warm; c.fill(); c.restore();
}

// ---- 방전관(hook·ending). s = 확대 배율(중심은 핵의 자리 ATOM), glow = 빛의 세기 0..1, gasA = 관 속 빛의 투명도(원자 하나하나로 갈라질 때 0 으로).
/** 유리관·전극(무광) + 관 속의 빛(빛나는 것, 분홍 — 수소). 배율이 커지면 관 속의 빛이 화면을 채운다. */
export function tube(stage, s = 1, glow = 1, gasA = 1, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, T = TUBE, x0 = T.x0, x1 = T.x1, r = T.r, y0 = T.cy - r;
  const cap = cc => { cc.beginPath(); cc.moveTo(x0 + r, y0); cc.lineTo(x1 - r, y0); cc.arc(x1 - r, T.cy, r, -Math.PI / 2, Math.PI / 2); cc.lineTo(x0 + r, T.cy + r); cc.arc(x0 + r, T.cy, r, Math.PI / 2, Math.PI * 1.5); cc.closePath(); };
  const tf = cc => { cc.translate(ATOM.x, ATOM.y); cc.scale(s, s); cc.translate(-ATOM.x, -ATOM.y); };
  c.save(); c.globalAlpha *= clamp(a); tf(c);
  // 전선(무광) — 전극에서 아래로
  line(c, [[x0 + 26, T.cy + r - 4], [x0 + 26, T.cy + r + 150], [x0 - 40, T.cy + r + 330]], PAL.metalLo, 7);
  line(c, [[x1 - 26, T.cy + r - 4], [x1 - 26, T.cy + r + 150], [x1 + 40, T.cy + r + 330]], PAL.metalLo, 7);
  cap(c); c.fillStyle = PAL.glass; c.fill();
  c.restore();
  if (glow > 0.01 && gasA > 0.01) lit(stage, cc => {
    cc.save(); cc.globalAlpha *= clamp(a) * clamp(gasA); tf(cc); cap(cc); cc.clip();
    const g = cc.createLinearGradient(0, y0, 0, T.cy + r), k = clamp(glow), hi = mix(LAMP.h, '#FFFFFF', 0.42);
    g.addColorStop(0, rgba(LAMP.h, 0.5 * k)); g.addColorStop(0.3, rgba(LAMP.h, 0.86 * k)); g.addColorStop(0.5, rgba(hi, 0.95 * k)); g.addColorStop(0.7, rgba(LAMP.h, 0.86 * k)); g.addColorStop(1, rgba(LAMP.h, 0.5 * k));
    cc.fillStyle = g; cc.fillRect(x0, y0, x1 - x0, 2 * r);
    cc.restore();
  }, {gain: 0.4});
  c.save(); c.globalAlpha *= clamp(a); tf(c);
  // 전극(무광 금속 두 톤)과 유리의 테두리
  for (const [ex, sg] of [[x0 + 6, 1], [x1 - 6, -1]]) {
    rect(c, sg > 0 ? ex : ex - T.cap, T.cy - r * 0.62, T.cap, r * 1.24, 12, PAL.metalLo);
    rect(c, sg > 0 ? ex + 6 : ex - T.cap + 6, T.cy - r * 0.62 + 6, T.cap - 12, r * 0.5, 8, PAL.metal);
  }
  cap(c); c.strokeStyle = rgba(PAL.glassEdge, 0.55); c.lineWidth = 2.5 / Math.max(1, s * 0.5); c.stroke();
  c.restore();
}

// ---- 확대의 중간 단계(hook·ending): 관 속의 빛이 원자 낱낱의 불빛으로 갈라져 보인다. 원자(무광 한색 점)가 확대의 중심(ATOM)에서 바깥으로 날아가며 화면 밖으로 나간다.
const FIELD = (() => { const R = rng(4242); return Array.from({length: 54}, () => ({th: R() * TAU, d0: 3 * Math.pow(70, R()), ph: R(), per: 0.7 + 0.8 * R()})); })();
/**
 * z = 확대 깊이(0 에서 1.6 으로 가는 동안 원자 사이가 약 170배 벌어진다 — hook 은 z 를 키우고 ending 은 줄인다), a = 투명도, t = 불빛이 깜박이는 시계(영상 시각).
 * 원자마다 가끔 분홍 불빛(빛나는 것)을 낸다 — 관의 빛이 이 불빛들의 합이라는 뜻.
 */
export function atomField(stage, z, a, t) {
  if (a <= 0.01) return;
  const c = stage.ctx, k = Math.exp(3.2 * z), P = [];
  for (const f of FIELD) {
    const d = f.d0 * k; if (d > 1500) continue;
    const x = ATOM.x + d * Math.cos(f.th), y = ATOM.y + d * Math.sin(f.th); if (x < -20 || x > W + 20 || y < 100 || y > 1250) continue;
    P.push([x, y, clamp(1.6 + d * 0.012, 1.6, 9), clamp((d - 5) / 20), ((t / f.per + f.ph) % 1 + 1) % 1]);
  }
  c.save(); const base = c.globalAlpha * clamp(a);
  for (const [x, y, r, e] of P) { c.globalAlpha = base * 0.85 * e; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = PAL.cool; c.fill(); }
  c.restore();
  lit(stage, cc => {
    cc.save(); const b2 = cc.globalAlpha * clamp(a);
    for (const [x, y, r, e, u] of P) {
      if (u > 0.24) continue; const f = Math.sin(Math.PI * u / 0.24);
      cc.globalAlpha = b2 * e * f; cc.beginPath(); cc.arc(x, y, r + 3, 0, TAU); cc.fillStyle = LAMP.h; cc.fill();
      cc.beginPath(); cc.arc(x, y, (r + 3) * 0.5, 0, TAU); cc.fillStyle = CORE(LAMP.h); cc.fill();
    }
    cc.restore();
  }, {gain: 0.7});
}

export {M};
export {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, progressBar};
