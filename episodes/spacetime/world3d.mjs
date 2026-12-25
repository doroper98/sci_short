// 123 시공간 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다'). 120 이중 슬릿 world3d.mjs 의 카메라·색·막대 도구를 옮겨 와
// 이 편의 물체(3차원 격자·지구·사과·시계·수레·시간×높이 판·고무판·땅·우주정거장·원자 구름)를 더했다. 글·계기 눈금·자막만 2D(scenes.mjs).
// 격자는 카메라를 보는 가는 띠 수만 개를 한 메시로 묶는다. 멀거나 가장자리인 줄은 바탕색으로 스러진다(빛이 아니라 무광 선).
// 빛나는 것(glowMat → HDR 빛 지도): 시계의 똑딱임, 사과가 지나온 길, 원자의 빛. 나머지는 무광.
import {createRequire} from 'node:module'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import * as M from './model.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas, loadImage} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');

export const vec = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.1, 200);
const RIGHT = vec(1, 0, 0), UP = vec(0, 1, 0), FWD = vec(0, 0, -1);
let PXK = 1;            // 거리 1 에서 화면 1 px 의 세계 길이
/** 카메라: target 을 화면 자리 at 에 둔 채 yaw·pitch 로 돌린다. dist = 거리, fov = 세로 화각 */
export function view({yaw = 0, pitch = 0, target = vec(0, 0, 0), at = [540, 820], dist = 12, fov = 36} = {}) {
  cam.fov = fov; cam.clearViewOffset?.(); cam.aspect = 1080 / 1920; cam.updateProjectionMatrix(); PXK = 2 * Math.tan(fov / 2 * D2R) / 1920;
  const dir = vec(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(target).addScaledVector(dir, dist); cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
  cam.position.addScaledVector(RIGHT, -(at[0] - 540) * PXK * dist).addScaledVector(UP, (at[1] - 960) * PXK * dist); cam.updateMatrixWorld(true); cam.getWorldDirection(FWD); FOCUS = dist;
}
let FOCUS = 12;
const PC = new THREE.PerspectiveCamera();
export function project(v) { PC.fov = cam.fov; PC.aspect = 1080 / 1920; PC.near = 0.1; PC.far = 200; PC.updateProjectionMatrix(); PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true); const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920]; }

// ---- 색: 톤 매핑(AgX)을 거꾸로 풀어 평평한 색이 의도한 sRGB 로 나오게(120 world3d.mjs 와 같음) ----
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), enc = v => { const c = clamp(v); return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
const agxC = x => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
function agx([r, g, b]) { r *= 1.25; g *= 1.25; b *= 1.25;
  const lg = v => (Math.min(4.026069, Math.max(-12.47393, Math.log2(Math.max(v, 1e-10)))) + 12.47393) / 16.499, pw = v => Math.pow(Math.max(agxC(lg(v)), 0), 1.15);
  let a = pw(0.842479 * r + 0.0784336 * g + 0.0792237 * b), c = pw(0.0423282 * r + 0.8784686 * g + 0.0791662 * b), d = pw(0.0423757 * r + 0.0784336 * g + 0.8791430 * b);
  const l = 0.2126 * a + 0.7152 * c + 0.0722 * d; a = l + (a - l) * 1.6; c = l + (c - l) * 1.6; d = l + (d - l) * 1.6;
  return [1.196879 * a - 0.0980209 * c - 0.0990297 * d, -0.0528969 * a + 1.1519031 * c - 0.0989612 * d, -0.0529716 * a - 0.0980435 * c + 1.1510737 * d].map(v => enc(Math.pow(Math.max(v, 0), 2.2))); }
export const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const CC = new Map();
function inkRGB(t) { const T = t.map(s => s2l(Math.max(0.02, s))); let v = T.slice(); for (let i = 0; i < 80; i++) { const o = agx(v).map(s2l); v = v.map((x, k) => clamp(x * Math.pow((T[k] + 1e-4) / (o[k] + 1e-4), 0.6), 1e-5, 12)); } return v; }
export function ink(h) { let v = CC.get(h); if (!v) CC.set(h, v = inkRGB(hex3(h))); return v; }
export const lin = h => hex3(h).map(s2l), glowInk = (h, k = 1) => hex3(h).map(s => s2l(s) * k);
/** 색 → 진하기 0~1 의 65단 표 [r, g, b, 진하기](선 층은 진하기로 바탕에 스러진다) */
const RAMPS = new Map();
function ramp(h) { let R = RAMPS.get(h); if (!R) RAMPS.set(h, R = Array.from({length: 65}, (_, i) => [...ink(h), i / 64])); return R; }

// ---- 물건 창고 ----
const groups = [], POOLS = []; let USED = new Set();
function group() { const g = new THREE.Group(); g.visible = false; scene.add(g); groups.push(g); return g; }
const use = g => { USED.add(g); g.visible = true; };
function pool(n, make) { const G = group(), items = []; const P = {k: 0, next() { use(G); if (P.k >= items.length) { if (items.length >= n) return null; const m = make(); G.add(m); items.push(m); } const m = items[P.k++]; m.visible = true; return m; }, reset() { for (let i = 0; i < P.k; i++) items[i].visible = false; P.k = 0; }}; POOLS.push(P); return P; }
const RIB = [];
/** 프레임 시작: 비우기. view() 뒤에 부른다. */
export function reset() { for (const g of USED) g.visible = false; USED = new Set(); PROBE.mask.length = 0; for (const p of POOLS) p.reset(); for (const r of RIB) r.k = 0; }
export function draw(stage, o = {}) { for (const r of RIB) r.end(); if (PROBE.on) return PROBE.on(lines, cam, PXK); const {feather: F, ...q} = o; q.dof ??= 0.22; q.focus ??= FOCUS - 0.4;
  if (!F) return drawThree(stage, scene, cam, q);
  const [rx, ry, rw, rh] = q.rect, ctx = stage.ctx, S = [[ry, F[0], 1], [ry + rh - F[1], F[1], -1]].filter(s => s[1] > 0).map(([y, h, d]) => ({y, h, d, img: ctx.getImageData(rx, y, rw, h)})), r = drawThree(stage, scene, cam, q);
  for (const s of S) { const now = ctx.getImageData(rx, s.y, rw, s.h), a = s.img.data, b = now.data; for (let y = 0; y < s.h; y++) { let k = (y + 0.5) / s.h; if (s.d < 0) k = 1 - k; k = smooth(k); for (let i = y * rw * 4, e = i + rw * 4; i < e; i++) b[i] = lerp(a[i], b[i], k); } ctx.putImageData(now, rx, s.y); }
  return r; }

// ---- 띠(카메라를 보는 가는 선) 묶음 ----
class Ribbons {
  constructor(n, glow) { this.n = n; this.k = 0; this.glow = glow; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 12); const nor = this.nor = new Float32Array(n * 12); if (glow) for (let i = 2; i < nor.length; i += 3) nor[i] = 1;
    this.idx = new Uint32Array(n * 6); for (let i = 0; i < n; i++) this.idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 0.01);
    const m = glow ? glowMat('#ffffff', 1) : flatMat('#ffffff'); m.vertexColors = true; this.g = g; this.mesh = new THREE.Mesh(g, m); this.mesh.userData.lines = !glow; this.G = group(); this.G.add(this.mesh); RIB.push(this); }
  /** 토막 a → b, 굵기 w(px, 거리 FOCUS 기준이 아니라 화면 px), 양 끝 색(선형) */
  seg(ax, ay, az, bx, by, bz, w, ca, cb) {
    if (this.k >= this.n) return; const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    const da = (ax - cx) * FWD.x + (ay - cy) * FWD.y + (az - cz) * FWD.z, db = (bx - cx) * FWD.x + (by - cy) * FWD.y + (bz - cz) * FWD.z; if (da < 0.2 && db < 0.2) return; use(this.G);
    const dx = bx - ax, dy = by - ay, dz = bz - az, vx = ax - cx, vy = ay - cy, vz = az - cz; let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
    const ha = w * PXK * Math.max(0.2, da) / 2, hb = w * PXK * Math.max(0.2, db) / 2, o = this.k++ * 12, p = this.pos, c = this.col;
    p[o] = ax - sx * ha; p[o + 1] = ay - sy * ha; p[o + 2] = az - sz * ha; p[o + 3] = ax + sx * ha; p[o + 4] = ay + sy * ha; p[o + 5] = az + sz * ha;
    p[o + 6] = bx - sx * hb; p[o + 7] = by - sy * hb; p[o + 8] = bz - sz * hb; p[o + 9] = bx + sx * hb; p[o + 10] = by + sy * hb; p[o + 11] = bz + sz * hb;
    for (let i = 0; i < 3; i++) { c[o + i] = c[o + 3 + i] = ca[i]; c[o + 6 + i] = c[o + 9 + i] = cb[i]; }
    if (!this.glow) { const N = this.nor; N[o] = N[o + 3] = ca[3]; N[o + 6] = N[o + 9] = cb[3]; }
  }
  end() { this.g.setIndex(new THREE.BufferAttribute(this.idx.subarray(0, this.k * 6), 1)); }
}
const lines = new Ribbons(60000, false), glowLines = new Ribbons(3000, true);
/** 평평한 선: 점 목록, 굵기 px, 색, 진하기(바탕색으로 스러짐) */
export function polyline(P, w, color, a = 1) { const R = ramp(color), al = typeof a === 'function' ? a : () => a; let pa = al(0); for (let i = 1; i < P.length; i++) { const pb = al(i / (P.length - 1)); if (pa > 0.008 || pb > 0.008) lines.seg(P[i - 1].x, P[i - 1].y, P[i - 1].z, P[i].x, P[i].y, P[i].z, w, R[Math.round(clamp(pa) * 64)], R[Math.round(clamp(pb) * 64)]); pa = pb; } }
/** 물체(지구·사과·시계)를 선보다 앞에 두기. 선을 잘라내면 물체 가장자리 앞에서 끊겨 보이므로 자르지 않는다:
 *  물체 앞을 지나는 점을 보는 방향 그대로 물체 뒤로 민다(화면 자리는 같다) → 깊이 검사가 물체 윤곽에서 화소 단위로 가린다. mask = [[중심, 반지름], …] */
export const PROBE = {on: false, mask: []};   // tools/line_ends.mjs 가 켠다(선 끝 검사)
export function pusher(mask = []) { PROBE.mask.push(...mask);
  const c = cam.position, M = mask.filter(m => m[1] > 0.005).map(([q, r]) => { const x = q.x - c.x, y = q.y - c.y, z = q.z - c.z, L = Math.hypot(x, y, z); return [x / L, y / L, z / L, L, Math.min(0.9, (2.4 * r / L) ** 2), L + r * 1.35]; });
  return p => { const x = p[0] - c.x, y = p[1] - c.y, z = p[2] - c.z, L = Math.hypot(x, y, z); let T = L; for (const m of M) { const k = (x * m[0] + y * m[1] + z * m[2]) / L; if (k > 0 && 1 - k * k < m[4] && T < m[5]) T = m[5]; } if (T === L) return p; const k = T / L; return [c.x + x * k, c.y + y * k, c.z + z * k]; };
}
/** 물체 뒤로 돌아가는 직선 */
export function maskedLine(A, B, w, color, a, mask, n = 48) { const f = pusher(mask), L = []; for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); L.push(vec(...f([p.x, p.y, p.z]))); } polyline(L, w, color, a); }
/** 빛나는 선(지나온 길): 밝은 심 + 색 */
export function glowline(P, w, color, a = 1) { const al = typeof a === 'function' ? a : () => a; let pa = al(0); for (let i = 1; i < P.length; i++) { const pb = al(i / (P.length - 1)); for (const [k, f] of [[1, 0.5], [0.4, 1.1]]) glowLines.seg(P[i - 1].x, P[i - 1].y, P[i - 1].z, P[i].x, P[i].y, P[i].z, w * k, glowInk(color, pa * f), glowInk(color, pb * f)); pa = pb; } }

// ---- 3차원 격자 ----
export const GRID = '#A9C4DE', S0 = 1.6;   // S0 = 격자 한 칸(지구 반지름의 1.6배). 지구는 칸 한가운데
/** 격자: 칸 s, 반경 칸 수 [nx, ny, nz], 점 변환 f(x, y, z) → [x, y, z], a = 진하기, far = 가운데에서 스러지는 반지름, center */
export function lattice(f, o = {}) {
  const s = o.s ?? S0, [nx, ny, nz] = o.n ?? [5, 7, 5], sub = o.sub ?? 6, a = o.a ?? 1, w = o.w ?? 2.2, far = o.far ?? 7, c0 = o.c ?? [0, 0, 0], R = ramp(o.color ?? GRID), R2 = o.hot && ramp(o.hotColor ?? '#FFB27A'), off = o.off ?? [S0 / 2, S0 / 2, S0 / 2], near0 = o.near ?? 1.5, dref = o.dref ?? FOCUS;
  if (a <= 0.02) return;
  const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
  const push = pusher(o.mask), B = o.back;
  const shade = (X, p) => { const r = Math.hypot(X[0] - c0[0], X[1] - c0[1], X[2] - c0[2]), d = Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz), bk = B ? smooth(((p[0] - B.x) * FWD.x + (p[1] - B.y) * FWD.y + (p[2] - B.z) * FWD.z) / 1.4) : 1; return bk * a * (1 - smooth((r - far * 0.45) / (far * 0.55))) * smooth((d - near0) / 2.5) * depthA(d - dref); };
  const depthA = q => q < 0 ? lerp(1, 0.16, smooth(-q / 3.2)) : lerp(1, 0.10, smooth(q / 5.5));   // 지구 깊이의 줄이 가장 또렷하고, 앞(지구를 가림)·뒤는 옅다
  const HM = R2 && Array.from({length: 17}, (_, i) => R.map((v, k) => v.map((x, j) => lerp(x, R2[k][j], i / 16)))), tint = h => HM && h > 0 ? HM[Math.round(clamp(h * 1.25) * 16)] : R;   // 난색은 서서히 섞는다(색이 갑자기 바뀌면 끊겨 보인다)
  const one = (X0, ax, n, hot) => { let pp = null, pa = 0, ph = 0; for (let i = -n * sub; i <= n * sub; i++) { const X = X0.slice(); X[ax] = i * s / sub + off[ax]; const raw = f(X[0], X[1], X[2]), end = smooth((n * sub - Math.abs(i)) / sub), q0 = shade(X, raw) * end, h = hot ? hot(X) * end : 0, q = Math.max(q0, h * a), p = push(raw); if (pp && (pa > 0.008 || q > 0.008)) lines.seg(pp[0], pp[1], pp[2], p[0], p[1], p[2], w + (h + ph) * 0.8, tint(ph)[Math.round(clamp(pa) * 64)], tint(h)[Math.round(clamp(q) * 64)]); pp = p; pa = q; ph = h; } };
  const hotOn = (ax, i, j) => o.hot && o.hot.ax !== undefined ? null : o.hot ? (o.hot(ax, i, j)) : null;
  for (let j = -ny; j < ny; j++) for (let k = -nz; k < nz; k++) one([0, j * s + off[1], k * s + off[2]], 0, nx, hotOn(0, j, k));
  for (let i = -nx; i < nx; i++) for (let k = -nz; k < nz; k++) one([i * s + off[0], 0, k * s + off[2]], 1, ny, hotOn(1, i, k));
  for (let i = -nx; i < nx; i++) for (let j = -ny; j < ny; j++) one([i * s + off[0], j * s + off[1], 0], 2, nz, hotOn(2, i, j));
}

// ---- 지구 ----
const EMAP = await (async () => { const im = await loadImage(path.join(here, 'earth.jpg')), c = createCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); return {w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data}; })();
function sphereGeo(nu, nv, color) { const g = new THREE.SphereGeometry(1, nu, nv), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(color(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
const eColor = (x, y, z) => { const lat = Math.asin(clamp(y, -1, 1)), lon = Math.atan2(x, z), u = (lon / (2 * Math.PI) + 0.5) * EMAP.w, v = (0.5 - lat / Math.PI) * EMAP.h, i = ((Math.floor(v) < EMAP.h ? Math.floor(v) : EMAP.h - 1) * EMAP.w + (Math.floor(u) % EMAP.w)) * 4; return [EMAP.d[i], EMAP.d[i + 1], EMAP.d[i + 2]].map(q => s2l(q / 255) * 0.92); };
let EG = null; const EARTH = pool(2, () => new THREE.Mesh(EG ??= sphereGeo(560, 300, eColor), mat('#ffffff', {roughness: 0.85, vertexColors: true})));
/** 지구: 중심 p, 반지름 r, lon = 앞에 보이는 경도(도), tilt */
export function earth(p = vec(0, 0, 0), r = 1, lon = 127, tilt = 18) { const m = EARTH.next(); m.position.copy(p); m.scale.setScalar(r); m.rotation.set(tilt * D2R, -lon * D2R, 0, 'XYZ'); return m; }

// ---- 사과 ----
const AP = (() => { // 회전체 + 다섯 골, 위아래 꼭지가 패임. 빛깔은 붉은 바탕에 노란 줄무늬
  const nu = 120, nv = 70, pos = [], col = [], idx = [], rd = lin('#A81F1C'), dk = lin('#7E1218'), yl = lin('#D99A3E'), gr = lin('#8E8A3A');
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const ph = Math.PI * j / nv, th = 2 * Math.PI * i / nu; // ph 0 = 꼭지
    const R = 1.0 * (1 - 0.0 * Math.cos(ph)) * Math.pow(Math.sin(ph), 0.82) * (1 + 0.10 * Math.cos(ph)), lobe = 1 + 0.035 * Math.cos(5 * th) * Math.pow(Math.max(0, -Math.cos(ph)), 1.2) + 0.018 * Math.cos(5 * th + 0.6) * Math.max(0, Math.cos(ph));
    let y = 0.90 * Math.cos(ph) - 0.42 * Math.exp(-((ph / 0.34) ** 2)) + 0.24 * Math.exp(-(((Math.PI - ph) / 0.30) ** 2)); pos.push(R * lobe * Math.cos(th), y, R * lobe * Math.sin(th));
    const st = 0.5 + 0.5 * Math.sin(th * 23 + 3 * Math.sin(th * 5) + ph * 1.5), top = Math.exp(-((ph / 0.62) ** 2)), side = 0.5 + 0.5 * Math.cos(th - 0.9); let c = rd.map((v, k) => lerp(v, dk[k], 0.35 * side + 0.15 * st)); c = c.map((v, k) => lerp(v, yl[k], clamp(0.30 * st * (0.35 + 0.65 * Math.exp(-(((ph - 1.0) / 0.7) ** 2))) * (1 - side) + 0.5 * top * (0.6 + 0.4 * st)))); c = c.map((v, k) => lerp(v, gr[k], 0.75 * Math.exp(-((ph / 0.24) ** 2)))); col.push(...c); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const STEM = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec(0, 0.42, 0), vec(0.02, 0.72, 0), vec(0.10, 1.02, 0.02), vec(0.22, 1.24, 0.04)]), 24, 0.045, 10), STEMTOP = new THREE.SphereGeometry(0.062, 14, 10);
const LEAF = (() => { const n = 24, m = 8, pos = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m * 2 - 1, w = 0.24 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.9); pos.push(0.1 + 0.78 * u, 0.98 + 0.36 * u - 0.30 * u * u + 0.10 * v * v * (0.4 + u) * 0.6, v * w + 0.02); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const APPLES = pool(6, () => { const G = new THREE.Group(); G.add(new THREE.Mesh(AP, mat('#ffffff', {roughness: 0.5, vertexColors: true, side: THREE.DoubleSide})), new THREE.Mesh(STEM, mat('#5A3E28', {roughness: 0.8})), new THREE.Mesh(LEAF, mat('#4E7A33', {roughness: 0.6, side: THREE.DoubleSide}))); const e = new THREE.Mesh(STEMTOP, mat('#6B4A30', {roughness: 0.8})); e.position.set(0.22, 1.24, 0.04); G.add(e); return G; });
/** 사과: 중심 p, 반지름 r, 회전(도), 위쪽 방향 up */
export function apple(p, r, spin = 0, up = null) { const g = APPLES.next(); if (!g) return; g.position.copy(p); g.scale.setScalar(r); g.quaternion.setFromUnitVectors(vec(0, 1, 0), up ? up.clone().normalize() : vec(0, 1, 0)); g.rotateY(spin * D2R); return g; }

// ---- 시계 ----
const DIAL = new THREE.CylinderGeometry(1, 1, 0.12, 64), RIM = new THREE.TorusGeometry(1.02, 0.11, 18, 72), BOX = new THREE.BoxGeometry(1, 1, 1), CAP = new THREE.CylinderGeometry(0.09, 0.09, 0.1, 24);
const CLOCKS = pool(24, () => { const G = new THREE.Group(), d = new THREE.Mesh(DIAL, mat('#D8D3C8', {roughness: 0.85})); d.rotation.x = Math.PI / 2; const rim = new THREE.Mesh(RIM, mat('#5F7F9E', {roughness: 0.55})); G.add(d, rim);
  for (let i = 0; i < 12; i++) { const t = new THREE.Mesh(BOX, mat('#3A3C42', {roughness: 0.8})), a = i * Math.PI / 6, L = i % 3 ? 0.11 : 0.2; t.scale.set(i % 3 ? 0.04 : 0.065, L, 0.03); t.position.set(Math.sin(a) * (0.84 - L / 2), Math.cos(a) * (0.84 - L / 2), 0.07); t.rotation.z = -a; G.add(t); }
  const H = new THREE.Group(), h = new THREE.Mesh(BOX, mat('#C8501E', {roughness: 0.6})); h.scale.set(0.085, 0.80, 0.04); h.position.set(0, 0.30, 0.11); H.add(h); const cap = new THREE.Mesh(CAP, mat('#3A3C42', {roughness: 0.6})); cap.rotation.x = Math.PI / 2; cap.position.z = 0.12; G.add(H, cap); G.userData.hand = H; return G; });
/** 시계: 자리 p, 반지름 r, 바늘 돌아간 바퀴 수 turn, 늘 카메라를 본다 */
export function clock(p, r, turn, o = {}) { const g = CLOCKS.next(); if (!g) return; g.position.copy(p); g.scale.setScalar(r); g.quaternion.copy(cam.quaternion); g.userData.hand.rotation.z = -turn * 2 * Math.PI;
  if (o.arc > 0.004) { const P = [], n = Math.max(2, Math.ceil(64 * o.arc)); for (let i = 0; i <= n; i++) { const q = i / n * o.arc * 2 * Math.PI; P.push(p.clone().addScaledVector(RIGHT, Math.sin(q) * r * 1.27).addScaledVector(UP, Math.cos(q) * r * 1.27)); } glowline(P, 9, '#FF9A4A', 0.95); }   // 지구를 놓은 뒤 이 시계에서 흐른 시간
  const k = turn - Math.floor(turn), f = Math.max(0, 1 - k / 0.22) * (o.tick ?? 1); if (f > 0.02 && turn > 0.02) ring(p.clone().addScaledVector(FWD, -0.02), r * (1.12 + 0.5 * (1 - f)), 3.2, '#FFC58A', 0.9 * f); return g; }
/** 빛나는 고리(카메라를 봄) */
export function ring(p, R, w, color, a) { const P = []; for (let i = 0; i <= 48; i++) { const q = i / 48 * 2 * Math.PI; P.push(p.clone().addScaledVector(RIGHT, Math.cos(q) * R).addScaledVector(UP, Math.sin(q) * R)); } glowline(P, w, color, a); }

// ---- 기본 덩어리 ----
const SPH = new THREE.SphereGeometry(1, 48, 32), CYL = new THREE.CylinderGeometry(1, 1, 1, 40), CONE = new THREE.ConeGeometry(1, 1, 40);
const BALLS = pool(400, () => new THREE.Mesh(SPH, mat('#ffffff'))), BOXES = pool(400, () => new THREE.Mesh(BOX, mat('#ffffff'))), CYLS = pool(200, () => new THREE.Mesh(CYL, mat('#ffffff'))), CONES = pool(24, () => new THREE.Mesh(CONE, mat('#ffffff')));
const set = (m, c, o) => { m.material.color.set(c); m.material.roughness = o.rough ?? 0.7; m.material.metalness = o.metal ?? 0; m.material.opacity = o.a ?? 1; m.material.transparent = (o.a ?? 1) < 0.999; return m; };
export function ball(p, r, c, o = {}) { const m = BALLS.next(); m.position.copy(p); m.scale.setScalar(r); return set(m, c, o); }
/** 상자: 중심, 크기 [x, y, z], 색, {q: 사원수} */
export function box(p, s, c, o = {}) { const m = BOXES.next(); m.position.copy(p); m.scale.set(...s); if (o.q) m.quaternion.copy(o.q); else m.rotation.set(0, 0, 0); return set(m, c, o); }
const Yv = vec(0, 1, 0);
export function cyl(a, b, r, c, o = {}) { const m = CYLS.next(), d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yv, d.normalize()); m.scale.set(r, l, r); return set(m, c, o); }
/** 무광 화살: a → b, 굵기 r */
export function arrow3(a, b, r, c, o = {}) { const d = b.clone().sub(a), l = d.length(); if (l < 1e-3) return; d.normalize(); const h = Math.min(l * 0.5, r * 4.2), e = b.clone().addScaledVector(d, -h); cyl(a, e, r, c, o); const m = CONES.next(); m.position.copy(e).addScaledVector(d, h / 2); m.quaternion.setFromUnitVectors(Yv, d); m.scale.set(r * 2.3, h, r * 2.3); set(m, c, o); }

// ---- 수레: 바퀴 둘과 굴대. 바퀴는 나란한 두 줄 위(진행 방향 dir, 옆 방향 side, 위 up) ----
const WHEEL = pool(4, () => { const G = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.18, 20, 64), mat('#2E2F35', {roughness: 0.9})); G.add(t); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 12, 56), mat('#B9B4A8', {roughness: 0.5})); G.add(rim); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 28), mat('#B9B4A8', {roughness: 0.5})); hub.rotation.x = Math.PI / 2; G.add(hub);
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(BOX, mat(i ? '#B9B4A8' : '#E07A34', {roughness: 0.55})), a = i * Math.PI / 4; s.scale.set(i ? 0.06 : 0.1, 0.5, 0.08); s.position.set(Math.sin(a) * 0.38, Math.cos(a) * 0.38, 0); s.rotation.z = -a; G.add(s); } return G; });
export function wheel(p, r, dir, side, turn) { const g = WHEEL.next(), x = dir.clone().normalize(), z = side.clone().normalize(), y = z.clone().cross(x); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.rotateZ(-turn); g.position.copy(p); g.scale.setScalar(r); }

// ---- 울퉁불퉁한 땅(둥근 지면) ----
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, sm = t => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); }, fbm = (x, y) => (noise(x, y) * 0.5 + noise(x * 2.1 + 5, y * 2.1 + 3) * 0.27 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15 + noise(x * 8.9, y * 8.9) * 0.08);
export const groundY = (x, z, R = 16) => Math.sqrt(R * R - x * x - z * z) - R;
const GROUND = (() => { const n = 260, S = 13, pos = [], col = [], base = [], idx = [], g1 = lin('#52663C'), g2 = lin('#76844E'), so = lin('#6B5238'); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * S * 2 * 0.62, z = (j / n - 0.5) * S * 2 * 0.62, f = fbm(x * 1.6 + 30, z * 1.6 + 40), f2 = fbm(x * 9 + 4, z * 9 + 8), flat = smooth((Math.hypot(x, z) - 0.7) / 1.5); pos.push(x, groundY(x, z) + (0.22 * (f - 0.5) + 0.06 * (f2 - 0.5)) * flat, z); let c = g1.map((v, k) => lerp(v, g2[k], smooth((f - 0.35) / 0.3))); c = c.map((v, k) => lerp(v, so[k], smooth((f2 - 0.56) / 0.2) * 0.6)); base.push(c.map(v => v * (0.75 + 0.5 * f2))); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); g.computeVertexNormals();
  // 음영을 직접 계산한 평평한 색(고급 경로의 스치는 반사가 풀밭을 허옇게 띄우지 않게). 사과 밑 그늘과 앞쪽 어둠도 여기서
  const N = g.attributes.normal, C = g.attributes.color, lx = -0.42, ly = 0.75, lz = 0.51; for (let i = 0; i < base.length; i++) { const x = pos[i * 3], z = pos[i * 3 + 2], d = Math.max(0, N.getX(i) * lx + N.getY(i) * ly + N.getZ(i) * lz), sh = 1 - 0.78 * Math.exp(-((x - 0.18) ** 2 / 0.42 + (z + 0.12) ** 2 / 0.30)), k = (0.10 + 1.25 * d * d) * sh * lerp(1, 0.16, smooth((z - 0.6) / 5)) * lerp(1, 0.55, smooth((-z - 1) / 5)); C.setXYZ(i, ...base[i].map(v => v * k)); }
  return g; })();
const GR = pool(1, () => { const m = flatMat('#ffffff'); m.vertexColors = true; return new THREE.Mesh(GROUND, m); });
export function ground() { return GR.next(); }

// ---- 우주정거장(국제우주정거장을 단순하게): 긴 뼈대, 태양 전지판 여덟 장, 모듈, 방열판 ----
function stationGeo() { const G = new THREE.Group(), B = (x, y, z, sx, sy, sz, c, o = {}) => { const m = new THREE.Mesh(BOX, mat(c, {roughness: o.rough ?? 0.6, metalness: o.metal ?? 0})); m.position.set(x, y, z); m.scale.set(sx, sy, sz); G.add(m); }, C = (a, b, r, c) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 32), mat(c, {roughness: 0.55})); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yv, d.clone().normalize()); G.add(m); };
  for (const s of [-1, 1]) for (const q of [-1, 1]) B(0, s * 0.035, q * 0.035, 2.2, 0.012, 0.012, '#C9C6BE');
  for (let i = 0; i <= 44; i++) { const x = -1.1 + i * 0.05; B(x, 0, 0.035, 0.006, 0.075, 0.008, '#A9A69E'); B(x, 0, -0.035, 0.006, 0.075, 0.008, '#A9A69E'); B(x, 0.035, 0, 0.006, 0.008, 0.075, '#A9A69E'); B(x, -0.035, 0, 0.006, 0.008, 0.075, '#A9A69E'); }
  for (const x of [-1.02, -0.78, 0.78, 1.02]) for (const s of [-1, 1]) { B(x, 0, s * 0.42, 0.19, 0.008, 0.66, '#3D3A55', {rough: 0.5}); for (let i = 0; i <= 10; i++) B(x, 0.006, s * (0.10 + i * 0.064), 0.19, 0.004, 0.005, '#B98A4A'); for (const e of [-0.064, 0, 0.064]) B(x + e, 0.006, s * 0.42, 0.004, 0.004, 0.66, '#B98A4A'); B(x, 0, s * 0.42, 0.012, 0.02, 0.68, '#D8D3C8'); }
  for (const x of [-0.32, 0.32]) B(x, -0.02, -0.24, 0.15, 0.008, 0.36, '#E6E3DC');
  C(vec(0, -0.10, -0.42), vec(0, -0.10, 0.10), 0.055, '#DAD6CC'); C(vec(0, -0.10, 0.12), vec(0, -0.10, 0.50), 0.062, '#CFCABF'); C(vec(-0.24, -0.10, 0.30), vec(0.24, -0.10, 0.30), 0.055, '#DAD6CC'); C(vec(0, -0.10, -0.62), vec(0, -0.10, -0.44), 0.045, '#B8B2A4'); C(vec(0, -0.24, 0.02), vec(0, -0.10, 0.02), 0.04, '#DAD6CC'); for (const z of [-0.43, -0.16, 0.11, 0.51]) C(vec(0, -0.10, z - 0.012), vec(0, -0.10, z + 0.012), 0.068, '#8E8A80');
  return G; }
const ST = pool(1, stationGeo);
/** 우주정거장: 중심 p, 배율 s, 진행 방향 d, 위(지구 반대쪽) u */
export function station(p, s, d, u) { const g = ST.next(), z = d.clone().normalize(), y = u.clone().normalize(), x = y.clone().cross(z).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.copy(p); g.scale.setScalar(s); }

// ---- 빛나는 원자 ----
const ATOM = pool(500, () => new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), glowMat('#ffffff', 1)));
export function atom(p, r, color, k) { const m = ATOM.next(); if (!m) return; m.position.copy(p); m.scale.setScalar(r); m.material.color.setRGB(...glowInk(color, k)); }
export const camRight = () => RIGHT.clone(), camUp = () => UP.clone();
