// 63 삼원색 — 장면 공통 부품. 88 전류의 kit.mjs(머리글·포스터·맺음·띠·글자 도구, 2026-12-08 위쪽 280 px 규칙)를 바탕으로
// 이 편의 계기(스펙트럼 판 + 세 세포 막대 + 보이는 색)와 벤 그림(계산 색으로 칸을 채움)을 더했다.
// 색의 역할: 무대 위의 원색 여섯 가지는 model.mjs 의 계산값(설명 대상)이다. 바탕·글자·이름표·계기 틀·막대는 film 팔레트(PAL)로 둔다.
import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas} = createRequire(path.join(HERE, '../../pipeline/render/package.json'))('@napi-rs/canvas');   // 툴킷과 같은 모듈
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, ensureGain, ring,
} from '../../pipeline/render/index.mjs';
import * as Mdl from './model.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#1E1E22',
  warm: '#FF7A22', warmHi: '#F5A066',          // 난색 = 주제어 · 추적 고리 · 지금 보는 것
  cool: '#5BA8F0', coolHi: '#A9D2FA',          // 한색 = 잔상 · 견주는 것
  wall: '#0E0E10',                              // 빛 무대의 어두운 벽(무광)
  metal: '#74767C', metalHi: '#9A9CA2', metalLo: '#46484D',   // 등·환등기·휴대전화의 몸통(무채색 무광)
  line: '#E9DFCF', grey: '#6C6A66',
};
export const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
export const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
export const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
export const win = (t, t0, t1, d = 0.4) => fadeIn(t, t0, d) * fadeOut(t, t1, d);

// ---------------------------------------------------------------------------------------------------
// 빛 지도 도구
// ---------------------------------------------------------------------------------------------------
/** 글자·계기 자리의 빛 지도를 끈다. */
export function unlitRect(stage, x, y, w, h, a = 1) {
  const g = ensureGain(stage), gc = g.ctx;
  if (a <= 0 || !g.dirty) return;
  const m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f); gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.fillRect(x, y, w, h); gc.restore();
}
/** 빛 지도에만 원을 찍는다(화면에는 그리지 않음) — 계산해 그린 빛 원반(벤 그림)용. */
export function gainDisk(stage, x, y, r, a = 1) {
  if (a <= 0.01 || r <= 0) return;
  const g = ensureGain(stage), gc = g.ctx, m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  gc.globalAlpha = clamp(a) * stage.ctx.globalAlpha; gc.fillStyle = '#fff'; gc.beginPath(); gc.arc(x, y, r, 0, 6.2832); gc.fill(); gc.restore();
  g.dirty = true;
}
export function gainRect(stage, x, y, w, h, a = 1) {
  if (a <= 0.01) return;
  const g = ensureGain(stage), gc = g.ctx, m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  gc.globalAlpha = clamp(a) * stage.ctx.globalAlpha; gc.fillStyle = '#fff'; gc.fillRect(x, y, w, h); gc.restore();
  g.dirty = true;
}
export function uText(stage, s, x, y, o = {}) {
  const size = o.size || 28, w = stage.measure(s, o) + 20, al = o.align || 'left';
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x - 10;
  if ((o.alpha ?? 1) > 0) unlitRect(stage, x0, y - size * 0.8, w, size * 1.4, 1);
  return stage.text(s, x, y, o);
}
/** 이름표(무채색, 어두운 판). (x, y) = 가운데. */
export function tagBox(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, size = o.size || 26, w = stage.measure(s, {size, weight: 700}) + 28, h = size + 18;
  unlitRect(stage, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 1);
  withAlpha(c, a, () => {
    rect(c, x - w / 2, y - h / 2, w, h, 10, rgba('#141416', 0.84), rgba(o.color || PAL.border, 0.95), 2);
    stage.text(s, x, y + 1, {size, weight: 700, color: o.ink || PAL.ink, align: 'center'});
  });
}
/** 이름표 + 지시선. */
export function tag(stage, s, ax, ay, lx, ly, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, col = o.color || PAL.ink;
  withAlpha(c, a, () => {
    line(c, [[ax, ay], [lx, ly]], 'rgba(8,8,10,0.8)', 5); line(c, [[ax, ay], [lx, ly]], rgba(col, 0.85), 2); circle(c, ax, ay, 5, col);
  });
  tagBox(stage, s, lx, ly, {...o, alpha: a});
}
/** 큰 숫자(연도·nm). */
export function bigNumber(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    uText(stage, s, x, y, {role: 'display', weight: 700, size: o.size || 76, color: o.color || PAL.warmHi, align: o.align || 'center', ...so});
    if (o.sub) uText(stage, o.sub, x, y + (o.size || 76) * 0.72, {size: 28, weight: 500, color: PAL.muted, align: o.align || 'center', ...so});
  });
}
/** 추적 고리(난색, 무광): 지금 보는 칸. */
export function tracer(c, x, y, r = 26, a = 1) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = 'rgba(8,8,10,0.75)'; c.lineWidth = 8; c.stroke();
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = PAL.warm; c.lineWidth = 4; c.stroke();
  c.restore();
}

// ---------------------------------------------------------------------------------------------------
// 띠
// ---------------------------------------------------------------------------------------------------
export function midBand(c, y0, y1, k = 0.6) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.18, `rgba(9,9,11,${k})`); g.addColorStop(0.85, `rgba(9,9,11,${k})`); g.addColorStop(1, 'rgba(9,9,11,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}
export function topBand(c) {   // 머리글(y 282~390) 뒤의 띠 — 위쪽 280 px 은 비워 둔다
  const y0 = 250, y1 = 420, g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.2, 'rgba(8,8,10,0.72)'); g.addColorStop(0.8, 'rgba(8,8,10,0.72)'); g.addColorStop(1, 'rgba(8,8,10,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}
export function captionBand(c) {
  const g = c.createLinearGradient(0, 1240, 0, 1920);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.5)'); g.addColorStop(0.4, 'rgba(8,8,10,0.42)'); g.addColorStop(0.65, 'rgba(8,8,10,0.2)'); g.addColorStop(1, 'rgba(8,8,10,0.2)');
  c.fillStyle = g; c.fillRect(0, 1240, W, 680);
}

// ---------------------------------------------------------------------------------------------------
// 머리글: 키커(y 295) + 제목(y 362) — 2026-12-08 위쪽 280 px 규칙(88 전류와 같은 자리)
// ---------------------------------------------------------------------------------------------------
export const TOP = {kicker: 295, rule: 321, title: 362, band: [258, 412]};
export function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, TOP.band[0], W, TOP.band[1] - TOP.band[0], 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, TOP.kicker, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, TOP.rule], [575, TOP.rule]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, TOP.title, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
/** L = [[시각, 키커, 제목], …] — 시각에 따라 바꿔 보인다. */
export function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}

// ---------------------------------------------------------------------------------------------------
// 포스터(0초 = 썸네일): 흰 물음 두 줄, 그 아래 주제어(삼원색)가 가장 크게. 답은 쓰지 않는다.
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['셋을 섞으면 빛은 흰색,', '물감은 왜 검은색일까?'], head: '셋을 섞으면 빛은 흰색, 물감은 검은색?', a: '삼원색', qy: 309, ay: 500, QS: 58, AS: 150};
export function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 70, yBot = POSTER.ay + POSTER.AS * 0.55 + 70;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.72));
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), aOne = smooth((q - 0.4) / 0.3);
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aOne > 0.01 && q < 1) withAlpha(c, aOne, () => stage.text(POSTER.head, 540, TOP.title, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
  const sa = lerp(POSTER.AS, 60, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title + 40, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.02 * sa}));
}

// ---------------------------------------------------------------------------------------------------
// 맺음: 결론 두 줄 + 끝 한 줄(머리글 자리, y 280 아래)
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['빛은 더하고, 물감은 뺀다', '원색이 셋인 까닭은 눈'];
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, aLine = a, y0 = 262) {
  if (a <= 0.01) return;
  const c = stage.ctx, h = 250;
  unlitRect(stage, 0, y0, W, h, 1);
  withAlpha(c, a, () => {
    midBand(c, y0, y0 + h, 0.8);
    CLOSING.forEach((s, i) => stage.text(s, 540, y0 + 66 + i * 76, {role: 'display', weight: 700, size: 58, color: i >= 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
    stage.text(END_LINE, 540, y0 + 212, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
  });
}

// ---------------------------------------------------------------------------------------------------
// 벤 그림 — 칸의 색은 계산값. 화소마다 원반의 덮임(가장자리 1 px 부드럽게)을 구해
//   빛: 선형 RGB = Σ 세기·덮임·원색(원색 빛 하나 = 화면의 순수한 원색 — model.mjs 의 M⁻¹)
//   잉크: 여덟 조합 색표를 덮임으로 섞음(면적 비례) — 조합 색 = 반사율의 곱(model.inkCombo)
// 원반 = [{x, y, r, a}] (a = 세기 또는 잉크의 진하기 0..1). 빛은 'screen' 합성으로 바탕 위에 얹고, 빛 지도에도 원반을 찍는다.
// ---------------------------------------------------------------------------------------------------
const LIN2ENC = new Uint8Array(4097);
for (let i = 0; i <= 4096; i++) { const v = i / 4096; LIN2ENC[i] = Math.round((v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255); }
const enc = v => LIN2ENC[Math.max(0, Math.min(4096, Math.round(v * 4096)))];
let BUF = null;
function buf(w, h) {
  if (!BUF || BUF.width < w || BUF.height < h) BUF = createCanvas(Math.max(w, BUF?.width || 0), Math.max(h, BUF?.height || 0));
  return BUF;
}
function bbox(disks, pad = 2) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const d of disks) { x0 = Math.min(x0, d.x - d.r); y0 = Math.min(y0, d.y - d.r); x1 = Math.max(x1, d.x + d.r); y1 = Math.max(y1, d.y + d.r); }
  return [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 + pad), Math.ceil(y1 + pad)];
}
/** 빛 원반들(원색 빛: col = [r,g,b] 선형 단위 — 보통 [1,0,0] 등). alpha 는 전체 투명도. */
export function lightVenn(stage, disks, o = {}) {
  const A = o.alpha ?? 1; disks = disks.filter(d => d.a > 0.004 && d.r > 0);
  if (A <= 0.01 || !disks.length) return;
  const [x0, y0, x1, y1] = bbox(disks), w = x1 - x0, h = y1 - y0, cv = buf(w, h), bc = cv.getContext('2d'), img = bc.createImageData(w, h), D = img.data;
  for (let j = 0; j < h; j++) {
    const py = y0 + j + 0.5;
    for (let i = 0; i < w; i++) {
      const px = x0 + i + 0.5; let R = 0, G = 0, B = 0;
      for (const d of disks) {
        const dx = px - d.x, dy = py - d.y, dd = d.r - Math.sqrt(dx * dx + dy * dy) + 0.5;
        if (dd <= 0) continue; const k = (dd >= 1 ? 1 : dd) * d.a;
        R += k * d.col[0]; G += k * d.col[1]; B += k * d.col[2];
      }
      const p = (j * w + i) * 4; D[p] = enc(R); D[p + 1] = enc(G); D[p + 2] = enc(B); D[p + 3] = 255;
    }
  }
  bc.putImageData(img, 0, 0);
  const c = stage.ctx; c.save(); c.globalAlpha *= A; c.globalCompositeOperation = 'screen'; c.drawImage(cv, 0, 0, w, h, x0, y0, w, h); c.restore();
  if (o.gain !== false) for (const d of disks) gainDisk(stage, d.x, d.y, d.r, A * d.a * (o.gain ?? 0.35));   // 넓은 빛 원반은 HDR 에서 약하게(약 2배) — 넓을수록 눈부시다(docs/HDR.md)
}
/** 잉크 원반들(같은 종이 위). table = 여덟 조합의 선형 색(model.table(inkCombo)), 인덱스 = 원반 순서의 비트. paper 는 그리지 않는다. */
export function inkVenn(stage, disks, table, o = {}) {
  const A = o.alpha ?? 1; if (A <= 0.01) return;
  const ds = disks.map((d, k) => ({...d, bit: 1 << k})).filter(d => d.a > 0.004 && d.r > 0);
  if (!ds.length) return;
  const [x0, y0, x1, y1] = bbox(ds), w = x1 - x0, h = y1 - y0, cv = buf(w, h), bc = cv.getContext('2d'), img = bc.createImageData(w, h), D = img.data;
  const n = disks.length, combos = 1 << n, wts = new Float64Array(combos);
  for (let j = 0; j < h; j++) {
    const py = y0 + j + 0.5;
    for (let i = 0; i < w; i++) {
      const px = x0 + i + 0.5; wts.fill(0); wts[0] = 1; let any = 0;
      for (const d of ds) {
        const dx = px - d.x, dy = py - d.y, dd = d.r - Math.sqrt(dx * dx + dy * dy) + 0.5;
        if (dd <= 0) continue; const k = (dd >= 1 ? 1 : dd) * d.a; any = Math.max(any, dd >= 1 ? 1 : dd);
        for (let m = combos - 1; m >= 0; m--) if (!(m & d.bit) && wts[m]) { wts[m | d.bit] += wts[m] * k; wts[m] *= 1 - k; }
      }
      const p = (j * w + i) * 4;
      if (!any) { D[p + 3] = 0; continue; }
      let R = 0, G = 0, B = 0;
      for (let m = 0; m < combos; m++) if (wts[m]) { const v = table[m]; R += wts[m] * v[0]; G += wts[m] * v[1]; B += wts[m] * v[2]; }
      D[p] = enc(R); D[p + 1] = enc(G); D[p + 2] = enc(B); D[p + 3] = Math.round(255 * any);
    }
  }
  bc.putImageData(img, 0, 0);
  const c = stage.ctx; c.save(); c.globalAlpha *= A; c.drawImage(cv, 0, 0, w, h, x0, y0, w, h); c.restore();
}
/** 종이(무광): 흰 종이의 계산 색(흰 등 아래 PAPER), 아래쪽이 조금 어두운 면 + 그림자. */
export function paper(stage, x, y, w, h, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, col = Mdl.css(Mdl.reflLin(Mdl.PAPER_SPEC));
  withAlpha(c, a, () => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 24; c.shadowOffsetY = 10; rect(c, x, y, w, h, 14, col); c.restore();
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.10)');
    rect(c, x, y, w, h, 14, g);
  });
}
/** 어두운 벽 판(빛 무대). */
export function wall(stage, x, y, w, h, a = 1) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => rect(stage.ctx, x, y, w, h, 18, rgba(PAL.wall, 0.92), rgba(PAL.border, 0.7), 2));
}
/** 세 원반의 자리: 가운데 (cx, cy), 떨어진 정도 off(r 배). 순서 = [왼쪽 위, 오른쪽 위, 아래]. row = 1 이면 가로 한 줄(간격 gap). */
export function trio(cx, cy, r, off, row = 0, gap = 2.1) {
  const tri = [210, 330, 90].map(a => [cx + off * r * Math.cos(a * Math.PI / 180), cy + off * r * Math.sin(a * Math.PI / 180)]);
  const ln = [[cx - gap * r, cy], [cx, cy], [cx + gap * r, cy]];
  const q = clamp(row);
  return tri.map((p, i) => [lerp(p[0], ln[i][0], q), lerp(p[1], ln[i][1], q)]);
}
/** 겹친 칸의 대표 자리(추적 고리를 놓을 곳): mask 비트(0..7) → 그 칸 안의 점. */
export function regionPoint(pos, r, mask) {
  const idx = [0, 1, 2].filter(i => mask & (1 << i));
  if (!idx.length) return null;
  const cx = (pos[0][0] + pos[1][0] + pos[2][0]) / 3, cy = (pos[0][1] + pos[1][1] + pos[2][1]) / 3;
  if (idx.length === 3) return [cx, cy];
  const mx = idx.reduce((s, i) => s + pos[i][0], 0) / idx.length, my = idx.reduce((s, i) => s + pos[i][1], 0) / idx.length;
  const dx = mx - cx, dy = my - cy, L = Math.hypot(dx, dy) || 1;
  // 원반 하나만의 칸: 그 원반의 가운데보다 바깥쪽(다른 둘에서 먼 쪽) / 둘이 겹친 칸: 셋째 원반의 반대쪽
  const d = idx.length === 1 ? L + r * 0.42 : r * 0.75;
  return [cx + dx / L * d, cy + dy / L * d];
}

// ---------------------------------------------------------------------------------------------------
// 계기: 스펙트럼 판(파장 380~720 nm) + 세 세포 막대(L·M·S) + 보이는 색. 모든 장면에서 같은 자리·같은 자.
// 스펙트럼의 넓이는 그 파장의 색(model.RAINBOW, 계산값)으로 칠한다 — 계기이므로 빛나지 않는다(lit 밖).
// ---------------------------------------------------------------------------------------------------
export const G = {x0: 92, x1: 620, base: 1192, top: 1062, barX: [672, 728, 784], barW: 40, sw: [836, 1098, 84, 84]};
export const gx = l => G.x0 + (l - Mdl.L0) / (Mdl.L1 - Mdl.L0) * (G.x1 - G.x0);
const RB = Mdl.RAINBOW.map(v => Mdl.css(v.map(x => x * 0.85)));
/** spec = 스펙트럼(Float64Array, 길이 N), k = 세로 배율(최댓값 → 높이). ghost = 점선으로 남길 옛 곡선. */
export function gauge(stage, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, H0 = G.base - G.top;
  unlitRect(stage, 50, G.top - 46, 900, G.base - G.top + 84, 1);
  withAlpha(c, a, () => {
    rect(c, 56, G.top - 40, 888, G.base - G.top + 76, 16, rgba('#141416', 0.82), rgba(PAL.border, 0.9), 2);
    // 무지개 띠(파장 눈금)
    for (let l = Mdl.L0; l < Mdl.L1; l += 2) { c.fillStyle = RB[l - Mdl.L0]; c.fillRect(gx(l), G.base + 3, gx(l + 2) - gx(l) + 0.6, 7); }
    // 스펙트럼(넓이 = 그 파장의 색)
    const draw = (s, k, fill, lw, col, dash) => {
      if (!s) return;
      if (fill) for (let i = 0; i < Mdl.N; i += 2) { const v = Math.min(1.08, s[i] * k); if (v <= 0.004) continue; c.fillStyle = RB[i]; c.fillRect(gx(Mdl.L0 + i), G.base - v * H0, gx(Mdl.L0 + i + 2) - gx(Mdl.L0 + i) + 0.6, v * H0); }
      c.beginPath(); for (let i = 0; i < Mdl.N; i += 2) { const v = Math.min(1.08, s[i] * k), x = gx(Mdl.L0 + i), y = G.base - v * H0; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
    };
    if (o.ghost) draw(o.ghost, o.k ?? 1, false, 2.5, rgba(PAL.coolHi, 0.85), [7, 6]);
    if (o.spec) draw(o.spec, o.k ?? 1, true, 2.5, PAL.ink);
    if (o.spec2) draw(o.spec2, o.k2 ?? o.k ?? 1, false, 3, PAL.coolHi, [10, 6]);
    // 세 세포의 감도 곡선(무채색 점선, 모형)
    const ca = o.cones ?? 0.8;
    if (ca > 0.01) withAlpha(c, ca, () => {
      for (const key of ['S', 'M', 'L']) {
        const s = Mdl.CONE[key]; c.beginPath();
        for (let i = 0; i < Mdl.N; i += 3) { const x = gx(Mdl.L0 + i), y = G.base - s[i] * H0 * 0.92; i ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.strokeStyle = rgba(PAL.muted, 0.95); c.lineWidth = key === o.hiCone ? 3.5 : 2; c.setLineDash([3, 5]); c.stroke(); c.setLineDash([]);
        const px = gx(Mdl.PEAKS[key]); stage.text(key, px + (key === 'L' ? 14 : key === 'M' ? -14 : 0), G.top - 16, {size: 24, weight: 700, color: key === o.hiCone ? PAL.warmHi : PAL.muted, align: 'center'});
      }
    });
    // 눈금
    for (const l of [400, 500, 600, 700]) { line(c, [[gx(l), G.base + 10], [gx(l), G.base + 16]], PAL.muted, 2); stage.text(String(l), gx(l), G.base + 30, {size: 24, weight: 500, color: PAL.muted, align: 'center'}); }
    stage.text('nm', G.x1 + 6, G.base + 30, {size: 24, weight: 500, color: PAL.muted, align: 'left'});
    // 막대(무채색 — 세포를 원색으로 칠하지 않는다)
    const bars = o.bars || [0, 0, 0], bars2 = o.bars2;
    ['L', 'M', 'S'].forEach((key, i) => {
      const x = G.barX[i], v = Math.min(1.12, Math.max(0, bars[i]));
      rect(c, x, G.top, G.barW, H0, 4, rgba('#000', 0.25), rgba(PAL.border, 0.9), 1.5);
      if (bars2) {
        const v2 = Math.min(1.12, Math.max(0, bars2[i]));
        rect(c, x + 2, G.base - v * H0, G.barW / 2 - 3, v * H0, 2, rgba(PAL.ink, 0.88));
        rect(c, x + G.barW / 2 + 1, G.base - v2 * H0, G.barW / 2 - 3, v2 * H0, 2, rgba(PAL.coolHi, 0.85));
      } else if (v > 0.003) rect(c, x + 3, G.base - v * H0, G.barW - 6, v * H0, 2, rgba(PAL.ink, 0.88));
      stage.text(key, x + G.barW / 2, G.base + 30, {size: 24, weight: 700, color: key === o.hiCone ? PAL.warmHi : PAL.muted, align: 'center'});
    });
    stage.text('반응', G.barX[1] + G.barW / 2, G.top - 16, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    // 보이는 색
    const [sx, sy, sw, sh] = G.sw;
    stage.text('보이는 색', sx + sw / 2, G.top - 16, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    if (o.seen) {
      if (o.seen2) { rect(c, sx, sy - 34, sw, sh / 2 + 10, 8, Mdl.css(o.seen)); rect(c, sx, sy + sh / 2 - 14, sw, sh / 2 + 10, 8, Mdl.css(o.seen2)); }
      else rect(c, sx, sy - 24, sw, sh + 20, 8, Mdl.css(o.seen));
    }
    rect(c, sx, sy - 24, sw, sh + 20, 8, null, rgba(PAL.border, 1), 2);
  });
}
/** 계기에 넣을 값: 빛 스펙트럼 → {spec(정규화), bars(흰색 대비), seen(선형 RGB)}. */
export function readLight(s, white = Mdl.WHITE_LIGHT, k = 1) {
  const v = Mdl.lms(s);
  return {spec: s, bars: Mdl.rel(v, white).map(x => x * k), seen: Mdl.lightLin(s).map(x => x * k)};
}

export {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, ring};
