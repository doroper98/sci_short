// 분자 그리기 — 장면과 무관한 부품(76 소금이 녹는 과정에서 만들고, 77 물과 얼음이 가져다 쓴다).
// 이 파일은 이 편의 장면·모형을 모른다. 아는 것은 pipeline/render 의 그리기 도구와 아래 상수뿐이다.
//
// 세계의 단위는 옹스트롬(Å = 100 pm). 오른손 좌표: x 오른쪽, y 위쪽, z 시청자 쪽.
// 카메라는 정사영(yaw·pitch·배율 px/Å). 깊이가 클수록 가깝다.
// 공은 면과 명암만 있는 무광 덩어리(반사광 없음 — 영상미 문법 2026-11-10). 미리 그린 그림(스프라이트)을 겹쳐 빠르게 그린다.
//
// 상수(출처):
//   이온 반지름 Na⁺ 1.02 Å, Cl⁻ 1.81 Å — 샤논 유효 반지름(6배위), https://en.wikipedia.org/wiki/Ionic_radius
//   Na–Cl 거리 2.8201 Å(격자 상수 5.6402 Å 의 절반) — https://en.wikipedia.org/wiki/Sodium_chloride
//   물: O–H 0.9584 Å, H–O–H 104.45° — https://water.lsbu.ac.uk/water/water_molecule.html
//   반데르발스 반지름 O 1.52 Å, H 1.20 Å(본디 1964) — 물 분자 공의 크기에만 쓴다.
//   휴대전화 화면 폭 7 cm(가정) — 배율 '실물 대비'의 기준.
import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
import {clamp, mix, rgba, line, withAlpha, DrawQueue} from '../../pipeline/render/index.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas} = createRequire(path.join(HERE, '../../pipeline/render/package.json'))('@napi-rs/canvas');

export const R_ION = {Na: 1.02, Cl: 1.81};
export const R_VDW = {O: 1.52, H: 1.20};
export const D_NACL = 2.8201;
export const R_OH = 0.9584, HOH_DEG = 104.45;
export const BALL = 0.62;                     // 그리는 공의 반지름 = 실제 반지름 × BALL(크기 비는 실제, 겹침을 줄이려 모두 같은 배율로 줄임)
export const PHONE_W_M = 0.07, SCREEN_W_PX = 1080;
/** 화면 배율(실물 대비): 1 Å 가 k px 일 때. 휴대전화 화면 폭 7 cm = 1080 px 기준. */
export const magnification = pxPerA => pxPerA * 1e10 * PHONE_W_M / SCREEN_W_PX;
export const pxPerAFor = M => M / (1e10 * PHONE_W_M / SCREEN_W_PX);

// ---------------------------------------------------------------------------------------------------
// 벡터
// ---------------------------------------------------------------------------------------------------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
/** d 에 수직인 단위 벡터 하나(ref 쪽으로 기울인 것). */
export function perp(d, ref = [0, 0, 1]) {
  let e = sub(ref, mul(d, dot(ref, d)));
  if (len(e) < 1e-4) e = sub([0, 1, 0], mul(d, d[1]));
  return norm(e);
}

// ---------------------------------------------------------------------------------------------------
// 카메라(정사영)
// ---------------------------------------------------------------------------------------------------
/** {cx, cy, k(px/Å), yaw(도), pitch(도), at: 세계에서 화면 (cx, cy) 에 오는 점} */
export function camera(o) {
  const yaw = (o.yaw || 0) * Math.PI / 180, pitch = (o.pitch || 0) * Math.PI / 180, at = o.at || [0, 0, 0], k = o.k;
  const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const P = v => {
    const x = v[0] - at[0], y = v[1] - at[1], z = v[2] - at[2];
    const x1 = x * cy_ + z * sy_, z1 = -x * sy_ + z * cy_;          // yaw: 세로축 둘레
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;               // pitch: 위에서 내려다봄(양수)
    return [o.cx + x1 * k, o.cy - y2 * k, z2];
  };
  return {...o, k, P, M: magnification(k)};
}

// ---------------------------------------------------------------------------------------------------
// 무광 공 스프라이트: 면 색 + 명암(위 왼쪽에서 오는 빛, 반사광 없음) + 가장자리 어둡게
// ---------------------------------------------------------------------------------------------------
const SPR = new Map();
const LIGHT = norm([-0.45, 0.6, 0.66]);
function hexRgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
/** 반지름 r(px, 정수로 반올림), 색 col, 어둡게 dim(0..1 — 뒤쪽 층) */
export function ballSprite(col, r, dim = 0) {
  const R = Math.max(1, Math.round(r * 2) / 2), D = Math.round(dim * 8) / 8, key = col + '|' + R + '|' + D;
  let s = SPR.get(key); if (s) return s;
  const n = Math.ceil(R * 2 + 2), cv = createCanvas(n, n), c = cv.getContext('2d'), img = c.createImageData(n, n), d = img.data;
  const [cr, cg, cb] = hexRgb(col), c0 = (n - 1) / 2, f = 1 - 0.5 * D;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i - c0) / R, y = (c0 - j) / R, rr = x * x + y * y;
    const a = clamp((1 - Math.sqrt(rr)) * R + 0.5);          // 가장자리 부드럽게(1 px)
    if (a <= 0) continue;
    const z = Math.sqrt(Math.max(0, 1 - Math.min(1, rr)));
    const lam = Math.max(0, x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]);
    const sh = (0.42 + 0.62 * lam) * (0.82 + 0.18 * z) * f;  // 면의 명암(무광), 가장자리 조금 어둡게
    const o = 4 * (j * n + i);
    d[o] = Math.min(255, cr * sh); d[o + 1] = Math.min(255, cg * sh); d[o + 2] = Math.min(255, cb * sh); d[o + 3] = 255 * a;
  }
  c.putImageData(img, 0, 0);
  s = {cv, n, R}; SPR.set(key, s); return s;
}
export function drawBall(c, x, y, r, col, o = {}) {
  if (r < 0.5) return;
  const s = ballSprite(col, r, o.dim || 0), a = o.alpha ?? 1;
  if (a <= 0.01) return;
  const sc = r / s.R, w = s.n * sc;
  if (a < 1) { const g = c.globalAlpha; c.globalAlpha = g * a; c.drawImage(s.cv, x - w / 2, y - w / 2, w, w); c.globalAlpha = g; }
  else c.drawImage(s.cv, x - w / 2, y - w / 2, w, w);
}

// ---------------------------------------------------------------------------------------------------
// 색(테마와 별개 — 장면이 바꿔 줄 수 있다): 난색 = 양전하(Na⁺, 물의 수소 쪽), 한색 = 음전하(Cl⁻, 물의 산소 쪽은 회색 몸에 한색 물들임)
// ---------------------------------------------------------------------------------------------------
export const COL = {Na: '#F0893E', Cl: '#8CC3E6', O: '#56565C', H: '#A9A59F', link: '#E9DFCF'};

// ---------------------------------------------------------------------------------------------------
// 물 분자: 산소 자리 O, 쌍극자 방향 d(산소 → 두 수소의 가운데), 분자 평면 안의 수직 e
// ---------------------------------------------------------------------------------------------------
const HB = HOH_DEG / 2 * Math.PI / 180;
export function waterAtoms(O, d, e) {
  const a = Math.cos(HB) * R_OH, b = Math.sin(HB) * R_OH;
  return [O, add(O, add(mul(d, a), mul(e, b))), add(O, add(mul(d, a), mul(e, -b)))];
}
/** 산소가 이온 쪽을 보게(양이온): d = 이온에서 멀어지는 쪽. */
export const dipoleFromCation = (O, ion) => norm(sub(O, ion));
/** 수소 하나가 이온 쪽을 보게(음이온): O–H 결합 하나가 이온을 향하도록 d, e 를 정한다. */
export function dipoleToAnion(O, ion, ref = [0, 0, 1]) {
  const u = norm(sub(ion, O)), e0 = perp(u, ref);
  // 결합 방향 b1 = cos(HB)·d + sin(HB)·e  = u  →  d = cos(HB)·u − sin(HB)·e0' ,  e = sin(HB)·u + cos(HB)·e0'
  const d = norm(add(mul(u, Math.cos(HB)), mul(e0, -Math.sin(HB)))), e = norm(add(mul(u, Math.sin(HB)), mul(e0, Math.cos(HB))));
  return [d, e];
}
/** 각도로 정한 방향(열에 따른 천천히 도는 방향): 두 각 → d, e */
export function dirFromAngles(th, ph, ps) {
  const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
  const e0 = perp(d, [Math.cos(ps), 0, Math.sin(ps)]);
  return [d, e0];
}
/** 두 방향을 섞는다(q = 0 → a, 1 → b) */
export function blendDir(a, b, q) {
  if (q <= 0) return a; if (q >= 1) return b;
  const d = norm(lerp3(a[0], b[0], q));
  let e = lerp3(a[1], b[1], q); e = norm(sub(e, mul(d, dot(e, d))));
  return [d, e];
}

// ---------------------------------------------------------------------------------------------------
// 깊이 순서로 그리기
// ---------------------------------------------------------------------------------------------------
/**
 * items: [{kind: 'Na'|'Cl'|'W', p: [x,y,z], d?, e?(물), alpha?, dim?, col?(덮어쓰기), tint?: {O:col, H:col, q}, ring?}]
 * o: {zDim: [zFar, zNear] — 이 깊이 사이에서 뒤쪽을 어둡게, ball: 공 배율, after(q, cam): 같은 깊이 줄에 끼울 그림}
 */
export function drawMolecules(stage, cam, items, o = {}) {
  const c = stage.ctx, q = new DrawQueue(), k = cam.k * (o.ball ?? BALL), zf = o.zDim?.[0] ?? -6, zn = o.zDim?.[1] ?? 6;
  const dimOf = z => clamp((zn - z) / (zn - zf)) * (o.dimMax ?? 0.55);
  for (const it of items) {
    const a = it.alpha ?? 1; if (a <= 0.01) continue;
    if (it.kind === 'W') {
      const at = waterAtoms(it.p, it.d, it.e);
      const cO = it.colO || COL.O, cH = it.colH || COL.H;
      at.forEach((p, i) => {
        const s = cam.P(p), r = (i ? R_VDW.H : R_VDW.O) * k * (it.scale ?? 1);
        q.push(s[2] + (i ? 0.01 : 0), () => drawBall(c, s[0], s[1], r, i ? cH : cO, {alpha: a, dim: (it.dim ?? 0) + dimOf(s[2])}));
      });
    } else {
      const s = cam.P(it.p), r = R_ION[it.kind] * k * (it.scale ?? 1);
      q.push(s[2], () => drawBall(c, s[0], s[1], r, it.col || COL[it.kind], {alpha: a, dim: (it.dim ?? 0) + dimOf(s[2])}));
    }
  }
  if (o.extra) for (const [z, fn] of o.extra) q.push(z, fn);
  q.flush();
}

/** 끈(끌림의 표식 — 무광 가는 선, 신호가 아님). a, b 는 세계 좌표. q = 0..1 끊어짐(가운데서 벌어짐) */
export function link(stage, cam, a, b, o = {}) {
  const al = o.alpha ?? 1; if (al <= 0.01) return;
  const A = cam.P(a), B = cam.P(b), c = stage.ctx, br = clamp(o.broken ?? 0);
  withAlpha(c, al, () => {
    if (br <= 0) line(c, [[A[0], A[1]], [B[0], B[1]]], o.color || COL.link, o.width || 3);
    else {
      const g = 0.42 - 0.3 * br;                               // 끊긴 끈: 가운데가 벌어지며 양쪽으로 짧아짐
      const m1 = [A[0] + (B[0] - A[0]) * g, A[1] + (B[1] - A[1]) * g];
      const m2 = [B[0] + (A[0] - B[0]) * g, B[1] + (A[1] - B[1]) * g];
      c.save(); c.globalAlpha *= 1 - br * 0.85;
      line(c, [[A[0], A[1]], m1], o.color || COL.link, o.width || 3); line(c, [[B[0], B[1]], m2], o.color || COL.link, o.width || 3);
      c.restore();
    }
  });
}

/** 자 막대: 세계 길이 Lå(Å) 를 그 카메라의 배율로. 이름(예: '1 nm'). */
export function scaleBar(stage, cam, x, y, LA, label, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, w = LA * cam.k;
  withAlpha(c, a, () => {
    line(c, [[x, y], [x + w, y]], o.color || '#E9DFCF', 3, {cap: 'butt'});
    line(c, [[x, y - 8], [x, y + 8]], o.color || '#E9DFCF', 3, {cap: 'butt'});
    line(c, [[x + w, y - 8], [x + w, y + 8]], o.color || '#E9DFCF', 3, {cap: 'butt'});
    stage.text(label, x + w / 2, y + 26, {size: 24, weight: 700, color: o.color || '#E9DFCF', align: 'center', shadow: 'rgba(0,0,0,0.9)', shadowBlur: 12});
  });
}

/** 배율을 읽기 좋은 한국어 문자열로: 1,470만 배 · 12억 배 · 350 배 */
export function fmtMag(M) {
  if (M >= 1e8) { const v = M / 1e8; return (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + '억 배'; }
  if (M >= 1e4) return Math.round(M / 1e4).toLocaleString('en-US') + '만 배';
  if (M >= 10) return Math.round(M).toLocaleString('en-US') + ' 배';
  return (Math.round(M * 10) / 10) + ' 배';
}

export {mix, rgba};
