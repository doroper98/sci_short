// 81 세차운동 — 지구 무대(작업자 B, PLAN.md 4절 earth·myth). 장면 함수는 scenes_b.mjs, 여기는 무대와 부품만.
//
// 좌표(PLAN 4절): X = 오른쪽(달·태양 쪽), Z = 위(공전 궤도면에 수직 = 황도의 북극), Y = 화면 안쪽(오른손 좌표). 단위 = px.
//   카메라는 궤도면보다 12° 위에서 내려다보는 정사 투영. 화면 x = cx + X, 화면 y = cy − (Z·cos12° + Y·sin12°).
//   (PLAN 의 식은 "− Y·sin12°" 로 적혀 있으나 같은 줄의 설명 "Y 가 클수록, 곧 멀수록 화면에서 위"와 4절의 '앞쪽 = 고리의 아래 호'에
//    맞는 부호는 + 다. 고리의 중심 y 354, 세로 반지름 36 은 어느 부호든 같다.)
//   보는 사람 쪽 = V = (0, −cos12°, sin12°). 깊이(클수록 앞) = p·V.
// 자전축 a(φ, ε) = (sin ε cos φ, sin ε sin φ, cos ε). φ = 0 이면 북극이 오른쪽(달 쪽). 지구의 세차는 φ 가 줄어드는 쪽
//   (오른쪽 → 앞(보는 사람 쪽, 아래 호) → 왼쪽 → 뒤). 몸의 틀 M = Rz(φ)·Ry(ε)·Rz(θ), θ = 자전각(북극에서 보아 반시계, 증가).
// 팽이: 바닥의 한 점(화면 540, 930)에 선 축 b(ψ) = (sin 20° cos ψ, sin 20° sin ψ, cos 20°). 세차는 ψ 가 늘어나는 쪽
//   (오른쪽 → 뒤 → 왼쪽) — 중력의 비트는 힘은 쓰러뜨리는 쪽, 달·태양은 세우는 쪽이라 방향이 반대다(brief 단순화 메모).
// 그리기: 지구와 팽이는 픽셀마다 광선을 쏘는 무광 덩어리(2배 크기로 그려 줄여 붙임 — 가장자리 계단 없음).
//   지구 = 납작한 바다·육지·극관 세 색 + 한쪽의 옅은 음영 + 적도의 난색 띠(불룩한 곳). 광택·구름·대기 빛 없음.
//   육지 윤곽 = Natural Earth 1:110m(공용 자료, episodes/precession/land.json 을 읽기만 함). 없으면 자오선 띠 12개.
// 빛나는 것: 태양 원반 하나(lit). 나머지(지구·달·팽이·화살표·고리·계기·글자)는 무광.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
import {
  PAL, CORE, so, uText, unlitRect, label, note, tag, panel,
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, withAlpha, lit,
} from './kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas} = createRequire(path.join(HERE, '../../pipeline/render/package.json'))('@napi-rs/canvas');   // 툴킷과 같은 모듈

export const D2R = Math.PI / 180, TAU = Math.PI * 2;
export const EPS = 23.44;                       // 황도 기울기(°) — 화면 글은 23.4°
export const ST = {cx: 540, cy: 740, R: 230, flatMax: 0.12, axisLen: 430, southLen: 270, elev: 12};
const CE = Math.cos(ST.elev * D2R), SE = Math.sin(ST.elev * D2R);
export const VIEW = [0, -CE, SE];               // 보는 사람 쪽
const UPV = [0, SE, CE];                        // 화면 위쪽(세계)
export const MOON = {x: 965, y: 740, r: 44};
export const SUN = {x: 1010, y: 588, r: 18};
export const TOP = {pivotY: 930, tilt: 20, H: 330, R1: 130, ringLen: 627};
// 돌지 않는 팽이가 쓰러져 옆면(원뿔의 모선)이 바닥에 닿을 때의 기울기(끝은 그 자리) = 90° − atan(R1 / 0.52H) ≈ 53°
TOP.rest = 90 - Math.atan(TOP.R1 / (0.52 * TOP.H)) / D2R;
TOP.Zp = -(TOP.pivotY - ST.cy) / CE;            // 팽이 끝의 Z(바닥)
export const WIN = {x: 40, y: 290, w: 1000, h: 770, r: 28};        // 하늘 창(작업자 A 의 창과 같은 자리)
export const SKYRING = {cx: 540, cy: 665, r: 290};                // 하늘 창의 세차의 길(카메라 ring)

// ---------------------------------------------------------------------------------------------------
// 벡터·투영
// ---------------------------------------------------------------------------------------------------
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** 세계(지구 중심 기준 px) → [화면 x, 화면 y, 깊이(앞 +)] */
export const P = p => [ST.cx + p[0], ST.cy - (p[2] * CE + p[1] * SE), dot3(p, VIEW)];
/** 자전축 방향 */
export const axisDir = (phi, eps = EPS) => { const e = eps * D2R, f = phi * D2R; return [Math.sin(e) * Math.cos(f), Math.sin(e) * Math.sin(f), Math.cos(e)]; };
/** 기울기가 줄어드는 쪽(세우는 쪽)의 단위 벡터 = −∂a/∂ε */
export const upright = (phi, eps = EPS) => { const e = eps * D2R, f = phi * D2R; return [-Math.cos(e) * Math.cos(f), -Math.cos(e) * Math.sin(f), Math.sin(e)]; };
/** 세차의 앞쪽(φ 가 줄어드는 쪽) 접선 = −∂a/∂φ / sin ε */
export const precessTangent = phi => { const f = phi * D2R; return [Math.sin(f), -Math.cos(f), 0]; };

/** 3×3 (열 = 몸의 x, y, z 축의 세계 방향). Rz(φ)·Ry(ε)·Rz(θ) */
export function bodyMatrix(phi, eps, theta) {
  const f = phi * D2R, e = eps * D2R, t = theta * D2R;
  const cf = Math.cos(f), sf = Math.sin(f), ce = Math.cos(e), se = Math.sin(e), ct = Math.cos(t), stt = Math.sin(t);
  // Ry(ε)·Rz(θ) 의 열
  const c0 = [ce * ct, stt, -se * ct], c1 = [-ce * stt, ct, se * stt], c2 = [se, 0, ce];
  const rz = v => [cf * v[0] - sf * v[1], sf * v[0] + cf * v[1], v[2]];
  return [rz(c0), rz(c1), rz(c2)];
}
const tdot = (M, v) => [dot3(M[0], v), dot3(M[1], v), dot3(M[2], v)];     // Mᵀ v (세계 → 몸)
const mvec = (M, q) => add3(add3(mul3(M[0], q[0]), mul3(M[1], q[1])), mul3(M[2], q[2]));   // M q (몸 → 세계)

// ---------------------------------------------------------------------------------------------------
// 육지 자료 → 등장방형 가면(Float32, 1 = 육지)
// ---------------------------------------------------------------------------------------------------
const MW = 1024, MH = 512;
let LAND = null;
function landMask() {
  if (LAND !== null) return LAND;
  const cand = [path.join(HERE, 'land.json'), path.join(HERE, '../precession/land.json'), path.join(HERE, '../seasons/land.json')];
  const file = cand.find(f => fs.existsSync(f));
  if (!file) { console.warn('[earth] land.json 을 찾지 못해 자오선 띠로 그립니다'); LAND = false; return LAND; }
  const rings = JSON.parse(fs.readFileSync(file, 'utf8')).rings;
  const cv = createCanvas(MW, MH), c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, MW, MH); c.beginPath();
  const X = lon => (lon + 180) / 360 * MW, Y = lat => (90 - lat) / 180 * MH;
  for (const r of rings) {
    const un = [[r[0][0], r[0][1]]];
    for (let i = 1; i < r.length; i++) { let lo = r[i][0]; const pl = un[i - 1][0]; while (lo - pl > 180) lo -= 360; while (lo - pl < -180) lo += 360; un.push([lo, r[i][1]]); }
    const net = un[un.length - 1][0] - un[0][0];
    if (Math.abs(net) > 300) { const lat0 = un.reduce((m, p) => m + p[1], 0) < 0 ? -90 : 90; un.push([un[un.length - 1][0], lat0], [un[0][0], lat0]); }
    for (const sh of [-360, 0, 360]) un.forEach(([lo, la], i) => (i ? c.lineTo(X(lo + sh), Y(la)) : c.moveTo(X(lo + sh), Y(la))));
    c.closePath();
  }
  c.fillStyle = '#fff'; c.fill('evenodd');
  const img = c.getImageData(0, 0, MW, MH).data, m = new Float32Array(MW * MH);
  for (let i = 0; i < MW * MH; i++) m[i] = img[i * 4] / 255;
  LAND = m;
  return LAND;
}
function sampleLand(lat, lon) {   // 도 → 0..1 (쌍선형)
  const m = LAND; if (!m) return (Math.floor(((lon % 360) + 360) % 360 / 30) % 2) ? 1 : 0;
  const fx = ((lon + 180) / 360 * MW - 0.5 + MW * 4) % MW, fy = clamp((90 - lat) / 180 * MH - 0.5, 0, MH - 1.001);
  const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % MW, ax = fx - x0, ay = fy - y0;
  const a = m[y0 * MW + x0], b = m[y0 * MW + x1], cc = m[(y0 + 1) * MW + x0], d = m[(y0 + 1) * MW + x1];
  return (a * (1 - ax) + b * ax) * (1 - ay) + (cc * (1 - ax) + d * ax) * ay;
}

// ---------------------------------------------------------------------------------------------------
// 픽셀 광선 그리기(2배로 그려 반으로 줄여 붙임)
// ---------------------------------------------------------------------------------------------------
const SS = 2;
let OFF = null, OFFC = null;
function offscreen(w, h) {
  if (!OFF || OFF.width < w || OFF.height < h) { OFF = createCanvas(Math.max(w, OFF?.width || 0), Math.max(h, OFF?.height || 0)); OFFC = OFF.getContext('2d'); }
  return OFFC;
}
/** bbox(화면 px) 안을 픽셀마다 shade(x, y) → [r, g, b, a(0..1)] | null 로 칠해 stage 에 붙인다. */
function rayPaint(stage, x0, y0, w, h, shade, alpha = 1) {
  if (alpha <= 0.01) return;
  x0 = Math.floor(x0); y0 = Math.floor(y0); w = Math.ceil(w); h = Math.ceil(h);
  const W2 = w * SS, H2 = h * SS, oc = offscreen(W2, H2), img = oc.createImageData(W2, H2), D = img.data;
  for (let j = 0; j < H2; j++) {
    const y = y0 + (j + 0.5) / SS;
    for (let i = 0; i < W2; i++) {
      const c = shade(x0 + (i + 0.5) / SS, y);
      if (!c) continue;
      const k = (j * W2 + i) * 4;
      D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = Math.round(255 * (c[3] ?? 1));
    }
  }
  oc.putImageData(img, 0, 0);
  const ctx = stage.ctx;
  ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(OFF, 0, 0, W2, H2, x0, y0, w, h);
  ctx.restore();
}
const hex3 = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const LIGHT = norm3([0.85, -0.55, 0.55]);       // 태양 쪽(오른쪽·앞·위)에서 오는 옅은 빛 — 음영만, 광택 없음
const COL = {ocean: hex3('#2A5672'), oceanDeep: hex3('#234A63'), land: hex3('#76805A'), ice: hex3('#AAB1B3'), warm: hex3(PAL.warm)};

// ---------------------------------------------------------------------------------------------------
// 지구(타원체)
// ---------------------------------------------------------------------------------------------------
/** 상태 → 광선 계산에 쓸 값. s = {phi, eps, theta, flat} */
function earthGeom(s) {
  const R = ST.R, Rp = R * (1 - (s.flat || 0)), M = bodyMatrix(s.phi, s.eps ?? EPS, s.theta || 0);
  const ir2 = 1 / (R * R), ip2 = 1 / (Rp * Rp);
  const w = tdot(M, VIEW), bx = tdot(M, [1, 0, 0]), by = tdot(M, UPV);   // 몸 틀에서의 광선 방향 · 화면 x · 화면 위
  const A = (w[0] * w[0] + w[1] * w[1]) * ir2 + w[2] * w[2] * ip2;
  return {R, Rp, M, ir2, ip2, w, bx, by, A};
}
/** 몸 틀의 점 b(화면 기준점) 에서 앞쪽 교점까지의 d. 없으면 NaN. */
function earthHit(G, b) {
  const {w, ir2, ip2, A} = G;
  const B = 2 * ((b[0] * w[0] + b[1] * w[1]) * ir2 + b[2] * w[2] * ip2);
  const C = (b[0] * b[0] + b[1] * b[1]) * ir2 + b[2] * b[2] * ip2 - 1;
  const disc = B * B - 4 * A * C;
  return disc < 0 ? NaN : (-B + Math.sqrt(disc)) / (2 * A);
}
/** 세계 점 p 가 지구 뒤에 가려지는가(p 에서 보는 사람 쪽으로 쏜 광선이 지구에 닿는가). */
export function hiddenByEarth(s, p) {
  const G = s.G || earthGeom(s), b = tdot(G.M, p), {w, ir2, ip2, A} = G;
  const B = 2 * ((b[0] * w[0] + b[1] * w[1]) * ir2 + b[2] * w[2] * ip2);
  const C = (b[0] * b[0] + b[1] * b[1]) * ir2 + b[2] * b[2] * ip2 - 1;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return false;
  return (-B + Math.sqrt(disc)) / (2 * A) > 0 && C > -1e-6;   // 바깥의 점이고 앞쪽에 교점
}
/** 지구 — 무광 타원체. s = {phi, eps, theta, flat, band(0..1), alpha} */
export function drawEarth(stage, s) {
  const a = s.alpha ?? 1; if (a <= 0.01) return;
  landMask();
  const G = earthGeom(s), {R, Rp, M, bx, by, w} = G, band = s.band || 0, c = stage.ctx;
  // 바탕과 가르는 어두운 테두리(실루엣보다 3 px 크게)
  const sil = earthSilhouette(s, 120);
  withAlpha(c, a, () => {
    c.beginPath(); sil.forEach(([x, y], i) => { const dx = x - ST.cx, dy = y - ST.cy, l = Math.hypot(dx, dy) || 1, X = x + dx / l * 3, Y = y + dy / l * 3; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath();
    c.fillStyle = 'rgba(8,9,11,0.55)'; c.fill();
  });
  const ext = R + 4;
  rayPaint(stage, ST.cx - ext, ST.cy - ext, 2 * ext, 2 * ext, (x, y) => {
    const sx = x - ST.cx, sy = ST.cy - y;
    const b = [bx[0] * sx + by[0] * sy, bx[1] * sx + by[1] * sy, bx[2] * sx + by[2] * sy];
    const d = earthHit(G, b); if (Number.isNaN(d)) return null;
    const q = [b[0] + d * w[0], b[1] + d * w[1], b[2] + d * w[2]];
    const nb = norm3([q[0] / (R * R), q[1] / (R * R), q[2] / (Rp * Rp)]);
    const nw = mvec(M, nb);
    const lat = Math.asin(clamp(q[2] / Rp, -1, 1)) / D2R, lon = Math.atan2(q[1], q[0]) / D2R + (s.lon0 ?? 20);
    const land = sampleLand(lat, ((lon + 540) % 360) - 180);
    let col = [0, 1, 2].map(k => lerp(lerp(COL.ocean[k], COL.oceanDeep[k], 0.5 + 0.5 * Math.sin(lat * 0.05)), COL.land[k], land));
    const ice = smooth((Math.abs(lat) - 74) / 4);
    if (ice > 0) col = col.map((v, k) => lerp(v, COL.ice[k], ice * (Math.abs(lat) > 80 ? 1 : 0.35 + 0.65 * land)));
    if (band > 0) { const k2 = band * 0.55 * (1 - smooth((Math.abs(lat) - 4.5) / 4)); if (k2 > 0) col = col.map((v, k) => lerp(v, COL.warm[k], k2)); }
    const lam = Math.max(0, dot3(nw, LIGHT)), rim = Math.max(0, dot3(nw, VIEW));
    const sh = 0.56 + 0.34 * lam + 0.08 * rim;
    return [col[0] * sh, col[1] * sh, col[2] * sh, 1];
  }, a);
}
/** 타원체의 화면 실루엣(닫힌 점 목록). */
export function earthSilhouette(s, n = 96) {
  const G = earthGeom(s), {bx, by, w, ir2, ip2, A} = G, out = [];
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU, ux = Math.cos(t), uy = Math.sin(t);
    const b = [bx[0] * ux + by[0] * uy, bx[1] * ux + by[1] * uy, bx[2] * ux + by[2] * uy];
    const lin = 2 * ((b[0] * w[0] + b[1] * w[1]) * ir2 + b[2] * w[2] * ip2), quad = (b[0] * b[0] + b[1] * b[1]) * ir2 + b[2] * b[2] * ip2;
    const r = Math.sqrt(4 * A / Math.max(1e-12, 4 * A * quad - lin * lin));
    out.push([ST.cx + r * ux, ST.cy - r * uy]);
  }
  return out;
}
/** 적도(몸의 z = 0 원)를 앞 반은 실선, 뒤 반은 점선으로. */
export function earthEquator(stage, s, col, w = 2, a = 1) {
  if (a <= 0.01) return;
  const G = earthGeom(s), c = stage.ctx, n = 120, front = [], back = [];
  let seg = null, segFront = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n * TAU, q = [G.R * Math.cos(t), G.R * Math.sin(t), 0], p = mvec(G.M, q), nrm = mvec(G.M, [Math.cos(t), Math.sin(t), 0]);
    const f = dot3(nrm, VIEW) > 0, sp = P(p);
    if (seg && f === segFront) seg.push([sp[0], sp[1]]); else { if (seg) (segFront ? front : back).push(seg); seg = [[sp[0], sp[1]]]; if (seg.length && i > 0) { /* 이어지게 */ } segFront = f; }
  }
  if (seg) (segFront ? front : back).push(seg);
  withAlpha(c, a, () => {
    back.forEach(L => L.length > 1 && line(c, L, rgba(col, 0.45), w * 0.8, {dash: [4, 7]}));
    front.forEach(L => L.length > 1 && line(c, L, col, w));
  });
}

/** 세계의 선분을 지구에 가려지지 않는 조각들로(n 등분 검사). → [[[x,y],…], …] */
export function visibleRuns(s, A, B, n = 48) {
  const runs = []; let cur = null;
  const G = s.G || earthGeom(s), ss = {...s, G};
  for (let i = 0; i <= n; i++) {
    const p = add3(A, mul3(sub3(B, A), i / n)), hid = hiddenByEarth(ss, p), sp = P(p);
    if (!hid) { if (!cur) { cur = []; runs.push(cur); } cur.push([sp[0], sp[1]]); } else cur = null;
  }
  return runs.filter(r => r.length > 1);
}

// ---------------------------------------------------------------------------------------------------
// 팽이(회전체: 원뿔 + 테 + 윗면 + 심대)
// ---------------------------------------------------------------------------------------------------
const TOPCOL = {a: hex3('#9A8468'), b: hex3('#6E604F'), cap: hex3('#A8957A'), stem: hex3('#5A524B'), ghost: hex3(PAL.cool), ghostEdge: hex3(PAL.coolHi)};
function topPieces() {
  const {H, R1} = TOP;
  return [
    {kind: 'cone', h0: 0, h1: 0.52 * H, r0: 0, k: R1 / (0.52 * H), part: 'body'},
    {kind: 'cone', h0: 0.52 * H, h1: 0.64 * H, r0: R1, k: (0.8 * R1 - R1) / (0.12 * H), part: 'rim'},
    {kind: 'disc', h: 0.64 * H, r: 0.8 * R1, part: 'cap'},
    {kind: 'cone', h0: 0.64 * H, h1: 0.97 * H, r0: 0.075 * R1, k: 0, part: 'stem'},
    {kind: 'disc', h: 0.97 * H, r: 0.075 * R1, part: 'stemcap'},
  ];
}
const PIECES = topPieces();
/** 팽이의 몸 틀: 축 기울기 tilt(°), 세차각 psi(°), 자전각 spin(°) */
export const topMatrix = (psi, tilt, spin) => bodyMatrix(psi, tilt, spin);
export const topPivot = () => [0, 0, TOP.Zp];
export const topAxis = (psi, tilt = TOP.tilt) => axisDir(psi, tilt);
function topHit(b, w) {
  let best = -Infinity, hit = null;
  for (const pc of PIECES) {
    if (pc.kind === 'disc') {
      if (Math.abs(w[2]) < 1e-9) continue;
      const d = (pc.h - b[2]) / w[2], qx = b[0] + d * w[0], qy = b[1] + d * w[1];
      if (qx * qx + qy * qy <= pc.r * pc.r && d > best) { best = d; hit = {pc, d}; }
      continue;
    }
    const s0 = pc.r0 + pc.k * (b[2] - pc.h0), s1 = pc.k * w[2];
    const A = w[0] * w[0] + w[1] * w[1] - s1 * s1, B = 2 * (b[0] * w[0] + b[1] * w[1] - s0 * s1), C = b[0] * b[0] + b[1] * b[1] - s0 * s0;
    let roots;
    if (Math.abs(A) < 1e-9) { if (Math.abs(B) < 1e-12) continue; roots = [-C / B]; }
    else { const disc = B * B - 4 * A * C; if (disc < 0) continue; const sq = Math.sqrt(disc); roots = [(-B + sq) / (2 * A), (-B - sq) / (2 * A)]; }
    for (const d of roots) {
      const h = b[2] + d * w[2]; if (h < pc.h0 || h > pc.h1) continue;
      if (s0 + s1 * d < -1e-6) continue;
      if (d > best) { best = d; hit = {pc, d}; }
    }
  }
  return hit;
}
/** 팽이. o = {psi, tilt, spin, alpha, ghost(한색 잔상)} */
export function drawTop(stage, o) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const M = topMatrix(o.psi, o.tilt, o.spin || 0), piv = topPivot(), w = tdot(M, VIEW), bxv = tdot(M, [1, 0, 0]), byv = tdot(M, UPV);
  const pb = tdot(M, piv);
  // bbox: 축 끝과 몸통 둘레를 투영해서
  const ax = axisDir(o.psi, o.tilt), pts = [];
  for (const h of [0, 0.52 * TOP.H, 0.64 * TOP.H, TOP.H]) for (let i = 0; i < 12; i++) {
    const t = i / 12 * TAU, q = [TOP.R1 * 1.05 * Math.cos(t), TOP.R1 * 1.05 * Math.sin(t), h]; pts.push(P(add3(piv, mvec(M, q))));
  }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs) - 4, y0 = Math.min(...ys) - 4, x1 = Math.max(...xs) + 4, y1 = Math.max(...ys) + 4;
  const ghost = !!o.ghost, stripes = 6;
  if (ghost) {
    // 한색 잔상: 옅은 면 + 또렷한 가장자리(2배 그림에서 이웃이 비면 가장자리)
    const W2 = Math.ceil(x1 - x0) * SS, H2 = Math.ceil(y1 - y0) * SS, mask = new Uint8Array(W2 * H2);
    for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) {
      const sx = x0 + (i + 0.5) / SS - ST.cx, sy = ST.cy - (y0 + (j + 0.5) / SS);
      const b = [bxv[0] * sx + byv[0] * sy - pb[0], bxv[1] * sx + byv[1] * sy - pb[1], bxv[2] * sx + byv[2] * sy - pb[2]];
      if (topHit(b, w)) mask[j * W2 + i] = 1;
    }
    const e = 3;
    rayPaint(stage, x0, y0, x1 - x0, y1 - y0, (x, y) => {
      const i = Math.floor((x - Math.floor(x0)) * SS), j = Math.floor((y - Math.floor(y0)) * SS);
      if (i < 0 || j < 0 || i >= W2 || j >= H2 || !mask[j * W2 + i]) return null;
      const at = (ii, jj) => (ii < 0 || jj < 0 || ii >= W2 || jj >= H2 ? 0 : mask[jj * W2 + ii]);
      const edge = !at(i - e, j) || !at(i + e, j) || !at(i, j - e) || !at(i, j + e);
      return edge ? [...TOPCOL.ghostEdge, 0.9] : [...TOPCOL.ghost, 0.2];
    }, a);
    return;
  }
  rayPaint(stage, x0, y0, x1 - x0, y1 - y0, (x, y) => {
    const sx = x - ST.cx, sy = ST.cy - y;
    const b = [bxv[0] * sx + byv[0] * sy - pb[0], bxv[1] * sx + byv[1] * sy - pb[1], bxv[2] * sx + byv[2] * sy - pb[2]];
    const hit = topHit(b, w); if (!hit) return null;
    const {pc, d} = hit, q = [b[0] + d * w[0], b[1] + d * w[1], b[2] + d * w[2]], rad = Math.hypot(q[0], q[1]) || 1e-6;
    const nb = pc.kind === 'disc' ? [0, 0, 1] : norm3([q[0] / rad, q[1] / rad, -pc.k]);
    const nw = mvec(M, nb);
    const ang = Math.atan2(q[1], q[0]), fr = ((ang / TAU) * stripes + stripes * 4) % 1, sec = fr < 0.2 ? 0 : 1;   // 가는 칠한 줄(자전이 보이게)
    let col;
    if (pc.part === 'stem' || pc.part === 'stemcap') col = TOPCOL.stem;
    else if (pc.part === 'cap') col = (rad > 0.55 * TOP.R1) ? (sec ? TOPCOL.a : TOPCOL.b) : TOPCOL.cap;
    else col = sec ? TOPCOL.a : TOPCOL.b;
    const sh = 0.48 + 0.44 * Math.max(0, dot3(nw, LIGHT)) + 0.08 * Math.max(0, dot3(nw, VIEW));
    return [col[0] * sh, col[1] * sh, col[2] * sh, 1];
  }, a);
}
/** 팽이 아래 바닥(옅은 타원) + 접촉 그림자 */
export function drawFloor(stage, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, y = TOP.pivotY, rx = 300, ry = rx * SE;
  withAlpha(c, a, () => {
    const g = c.createRadialGradient(540, y, 0, 540, y, rx);
    g.addColorStop(0, 'rgba(120,118,112,0.16)'); g.addColorStop(1, 'rgba(120,118,112,0)');
    c.save(); c.translate(540, y); c.scale(1, ry / rx); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fillStyle = g; c.fill(); c.restore();
    c.beginPath(); c.ellipse(540, y, rx * 0.9, ry * 0.9, 0, 0, TAU); c.strokeStyle = rgba(PAL.muted, 0.28); c.lineWidth = 1.5; c.setLineDash([4, 8]); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.ellipse(540, y + 2, 26, 7, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill();
  });
}

// ---------------------------------------------------------------------------------------------------
// 축·고리·화살표
// ---------------------------------------------------------------------------------------------------
/** 축 끝이 그리는 고리 위의 점(지구). 길이 L, 기울기 ε, 방향 φ */
export const ringPoint = (phi, L = ST.axisLen, eps = EPS, base = [0, 0, 0]) => P(add3(base, mul3(axisDir(phi, eps), L)));
/** 고리(점선) — 화면 타원. rr = 가로 반지름, cy = 중심 y, ry = 세로 반지름 */
export function ringEllipse(c, cx, cy, rx, ry, col, w = 2, dash = [3, 7]) {
  c.save(); c.beginPath(); c.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); c.strokeStyle = col; c.lineWidth = w; if (dash) c.setLineDash(dash); c.stroke(); c.restore();
}
/** 지구 고리의 화면 모양 */
export const EARTH_RING = (() => { const L = ST.axisLen, e = EPS * D2R, Zc = L * Math.cos(e), r = L * Math.sin(e); return {cx: ST.cx, cy: ST.cy - Zc * CE, rx: r, ry: r * SE}; })();
/** 팽이 고리의 화면 모양 */
export const TOP_RING = (() => { const L = TOP.ringLen, e = TOP.tilt * D2R, Zc = TOP.Zp + L * Math.cos(e), r = L * Math.sin(e); return {cx: ST.cx, cy: ST.cy - Zc * CE, rx: r, ry: r * SE}; })();

/** a → b 무광 화살표(굵기 w, 채운 머리). dash 면 몸통만 점선. */
export function fatArrow(c, a, b, col, {w = 6, head = null, dash = null, alpha = 1, edge = true} = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 1.5 || alpha <= 0.01) return;
  const ux = dx / L, uy = dy / L, h = Math.min(head ?? (10 + w * 2.4), L * 0.7), hw = h * 0.55;
  const back = [b[0] - ux * h * 0.9, b[1] - uy * h * 0.9];
  const tri = [[b[0], b[1]], [b[0] - ux * h - uy * hw, b[1] - uy * h + ux * hw], [b[0] - ux * h + uy * hw, b[1] - uy * h - ux * hw]];
  withAlpha(c, alpha, () => {
    if (edge && !dash) line(c, [a, back], 'rgba(10,10,12,0.55)', w + 3, {cap: 'butt'});
    line(c, [a, back], col, w, {cap: 'butt', dash});
    c.beginPath(); c.moveTo(...tri[0]); c.lineTo(...tri[1]); c.lineTo(...tri[2]); c.closePath();
    if (edge) { c.strokeStyle = 'rgba(10,10,12,0.55)'; c.lineWidth = 2; c.stroke(); }
    c.fillStyle = col; c.fill();
  });
}
/** 화면 점 목록을 따라가는 굽은 화살표(끝에 머리). */
export function pathArrow(c, pts, col, {w = 6, alpha = 1, head = 22} = {}) {
  if (pts.length < 2 || alpha <= 0.01) return;
  const n = pts.length, b = pts[n - 1];
  // 머리 길이만큼 몸통을 덜 그린다
  let acc = 0, k = n - 1;
  while (k > 0 && acc < head * 0.85) { acc += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); k--; }
  const body = pts.slice(0, Math.max(2, k + 1)), dir = [b[0] - pts[k][0], b[1] - pts[k][1]], L = Math.hypot(...dir) || 1;
  const ux = dir[0] / L, uy = dir[1] / L, hw = head * 0.55;
  withAlpha(c, alpha, () => {
    line(c, body, 'rgba(10,10,12,0.55)', w + 3, {cap: 'butt'});
    line(c, body, col, w, {cap: 'butt'});
    c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[0] - ux * head - uy * hw, b[1] - uy * head + ux * hw); c.lineTo(b[0] - ux * head + uy * hw, b[1] - uy * head - ux * hw); c.closePath();
    c.strokeStyle = 'rgba(10,10,12,0.55)'; c.lineWidth = 2; c.stroke(); c.fillStyle = col; c.fill();
  });
}

/** 달(무광 원반) */
export function drawMoon(stage, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, {x, y, r} = MOON;
  withAlpha(c, a, () => {
    circle(c, x, y, r + 3, 'rgba(8,9,11,0.55)');
    const g = c.createLinearGradient(x + r, y - r * 0.3, x - r, y + r * 0.3);
    g.addColorStop(0, '#A9A59D'); g.addColorStop(1, '#6E6B66');
    circle(c, x, y, r, g);
    for (const [mx, my, mr] of [[-0.3, -0.25, 0.22], [0.2, -0.35, 0.15], [0.05, 0.2, 0.25], [-0.35, 0.35, 0.13]]) circle(c, x + mx * r, y + my * r, mr * r, 'rgba(80,78,74,0.32)');
  });
}
/** 태양(작은 lit 원반 — 이 무대에서 빛나는 것은 이것 하나) */
export function drawSun(stage, a = 1) {
  if (a <= 0.01) return;
  const {x, y, r} = SUN, col = '#FFB25A';
  lit(stage, c => {
    c.save(); c.globalAlpha *= a;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill();
    c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fillStyle = CORE(col); c.fill();
    c.restore();
  });
}

// ---------------------------------------------------------------------------------------------------
// 계기(y 1040~1230) — 왼쪽 '기울기', 오른쪽 '축이 가리키는 방향', 넓은 판(s08·s11)
// ---------------------------------------------------------------------------------------------------
export const PANEL = {L: {x: 60, y: 1040, w: 340, h: 190}, R: {x: 420, y: 1040, w: 600, h: 190}, Wd: {x: 60, y: 1040, w: 960, h: 190}};

/** 기울기 계기: 숫자 + 바늘(수직에서 오른쪽으로 0~90°). needles = [{deg, col, dash}] — 첫 바늘의 값이 숫자. */
export function tiltMeter(stage, needles, a = 1, {text = null} = {}) {
  if (a <= 0.01) return;
  const {x, y, w, h} = PANEL.L, c = stage.ctx;
  panel(stage, x, y, w, h, '기울기', a);
  const px = x + 196, py = y + h - 22, r = 104;
  withAlpha(c, a, () => {
    c.beginPath(); c.arc(px, py, r, -Math.PI / 2, 0); c.strokeStyle = rgba(PAL.muted, 0.55); c.lineWidth = 2; c.stroke();
    for (const dg of [0, 30, 60, 90]) {
      const t = dg * D2R, ux = Math.sin(t), uy = -Math.cos(t);
      line(c, [[px + ux * (r - 10), py + uy * (r - 10)], [px + ux * r, py + uy * r]], rgba(PAL.muted, 0.8), 2, {cap: 'butt'});
    }
    uText(stage, '0°', px, py - r - 8, {size: 22, weight: 500, color: PAL.muted, align: 'center'});
    uText(stage, '90°', px + r + 8, py + 2, {size: 22, weight: 500, color: PAL.muted, align: 'left'});
    for (const nd of [...needles].reverse()) {
      const t = nd.deg * D2R, tip = [px + Math.sin(t) * (r - 6), py - Math.cos(t) * (r - 6)];
      withAlpha(c, nd.alpha ?? 1, () => line(c, [[px, py], tip], nd.col, nd.w || 5, {dash: nd.dash || null}));
    }
    circle(c, px, py, 6, PAL.ink);
    const v = text ?? `${needles[0].deg.toFixed(1)}°`;
    uText(stage, v, x + 24, y + 116, {role: 'display', size: 50, weight: 700, color: PAL.warmHi, align: 'left', ...so});
  });
}
/** 방향 계기: 위에서 본 작은 원 위의 점(φ, 시계 방향으로 돈다) + 왼쪽 글(해 숫자). */
export function dirMeter(stage, phi, a = 1, {trail = null, big = null, bigCol = PAL.warmHi, sub = null, bigSize = 50} = {}) {
  if (a <= 0.01) return;
  const {x, y, w, h} = PANEL.R, c = stage.ctx;
  panel(stage, x, y, w, h, '축이 가리키는 방향', a);
  const cx = x + w - 96, cy = y + 104, r = 62;
  const pt = f => [cx + r * Math.cos(f * D2R), cy - r * Math.sin(f * D2R)];   // 위에서 본 모습: X 오른쪽, 먼 쪽(Y) 위
  withAlpha(c, a, () => {
    c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.strokeStyle = rgba(PAL.muted, 0.6); c.lineWidth = 2; c.setLineDash([3, 6]); c.stroke(); c.setLineDash([]);
    if (trail && Math.abs(trail[1] - trail[0]) > 0.5) {
      const L = []; const n = Math.ceil(Math.abs(trail[1] - trail[0]) / 4) + 1;
      for (let i = 0; i <= n; i++) L.push(pt(lerp(trail[0], trail[1], i / n)));
      line(c, L, rgba(PAL.warm, 0.9), 4);
    }
    circle(c, cx, cy, 4, PAL.muted);
    const p = pt(phi);
    line(c, [[cx, cy], p], rgba(PAL.warmHi, 0.9), 2.5);
    circle(c, p[0], p[1], 9, PAL.warm); circle(c, p[0], p[1], 9, 'rgba(0,0,0,0)');
    circle(c, cx + r + 16, cy, 6, '#8C8982');   // 달·태양 쪽(오른쪽) 표시 — 작은 무광 달
    note(stage, '위에서 본 모습', x + 24, y + 86, {size: 24, align: 'left'});
    if (big) uText(stage, big, x + 24, y + 150, {role: 'display', size: bigSize, weight: 700, color: bigCol, align: 'left', ...so});
    if (sub) uText(stage, sub, x + 24, y + 150 + 34, {size: 24, weight: 500, color: PAL.muted, align: 'left', ...so});
  });
}
/** 막대 계기(넓은 판 또는 오른쪽 판). rows = [{name, value, max, col, text}] */
export function barMeter(stage, box, title, rows, a = 1, {barX = 250, barW = 380, rowY = [1118, 1172], right = null} = {}) {
  if (a <= 0.01) return;
  const {x, y, w, h} = box, c = stage.ctx;
  panel(stage, x, y, w, h, title, a);
  withAlpha(c, a, () => {
    rows.forEach((r, i) => {
      const yy = rowY[i];
      uText(stage, r.name, x + 24, yy + 9, {size: 26, weight: 700, color: r.nameCol || PAL.ink, align: 'left'});
      const bx = x + barX, len = Math.max(0, Math.min(1, r.value / r.max)) * barW;
      c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(bx, yy - 11, barW, 22);
      line(c, [[bx, yy - 15], [bx, yy + 15]], rgba(PAL.muted, 0.8), 2, {cap: 'butt'});
      c.fillStyle = r.col; c.fillRect(bx + 1, yy - 10, len, 20);
      if (r.text) uText(stage, r.text, bx + barW + 14, yy + 9, {size: 26, weight: 700, color: r.textCol || PAL.ink, align: 'left'});
    });
    if (right) right();
  });
}

export {CE, SE};
