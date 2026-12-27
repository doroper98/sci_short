// 125 태양 자기장 — 3D 무대. 카메라·색·선 묶음(Ribbons)은 123 시공간 world3d.mjs 에서 옮겨 왔고, 이 편의 물체를 더했다:
// 태양 겉면(낟알무늬·흑점·극성 색), 속이 비쳐 보이는 태양(겉층 + 속 공), 감기는 자기력선, 흑점 고리, 표면 덩어리, 나침반, 막대판.
// 빛나는 것(glowMat → HDR 빛 지도): 속에서 올라오는 열, 표면의 흐름에 실린 자기장의 자취. 태양 겉면·선·흑점은 무광.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import * as M from './model.mjs';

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
export const DBG = {noLines: false};   // tools/track_check.mjs 가 켠다(선을 빼고 결만 본다)
export function polyline(P, w, color, a = 1) { if (DBG.noLines) return; const R = ramp(color), al = typeof a === 'function' ? a : () => a; let pa = al(0); for (let i = 1; i < P.length; i++) { const pb = al(i / (P.length - 1)); if (pa > 0.008 || pb > 0.008) lines.seg(P[i - 1].x, P[i - 1].y, P[i - 1].z, P[i].x, P[i].y, P[i].z, w, R[Math.round(clamp(pa) * 64)], R[Math.round(clamp(pb) * 64)]); pa = pb; } }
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
export const camRight = () => RIGHT.clone(), camUp = () => UP.clone();

// ---------------------------------------------------------------------------------------------------
// 태양 겉면: 정점마다 색을 계산하는 평평한 공(스스로 빛나는 천체라 한쪽 그늘을 만들지 않고 가장자리만 어둡다)
// ---------------------------------------------------------------------------------------------------
export const RS = 2.6;                                              // 태양 반지름(세계 단위)
export const onSun = (lat, lon, r = RS) => vec(Math.cos(lat) * Math.sin(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.cos(lon) * r);
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 91138233); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, sm = t => t * t * (3 - 2 * t);
export const noise3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), L = (a, b, q) => a + (b - a) * q; return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w); };
/** 낟알무늬: 세포 가장자리가 어둡다(보로노이 F2 − F1) */
function cells(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const I = i + p, J = j + q, K = k + r, dx = I + hash(I, J, K) - x, dy = J + hash(I + 57, J, K) - y, dz = K + hash(I, J + 91, K) - z, d = dx * dx + dy * dy + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 2.6); }
const rampOf = (stops, n = 256) => Array.from({length: n}, (_, i) => { const q = i / (n - 1); let k = 0; while (k < stops.length - 2 && q > stops[k + 1][0]) k++; const [a, ca] = stops[k], [b, cb] = stops[k + 1], f = clamp((q - a) / (b - a)), A = hex3(ca), B = hex3(cb); return inkRGB(A.map((v, j) => lerp(v, B[j], f))); });
export const SUNR = rampOf([[0, '#3A1D10'], [0.22, '#7A4320'], [0.5, '#C07C3C'], [0.78, '#EBBC74'], [1, '#FBE6BC']]);       // 가장자리 → 가운데(가장자리일수록 어둡고 붉다)
const INNR = rampOf([[0, '#1E100D'], [0.5, '#432016'], [1, '#64301D']]);                                   // 속 공
export const NC = '#E8722E', SC = '#4E9BE8';                                                              // N극(밖으로) = 난색, S극(안으로) = 한색
const N_INK = ink(NC), S_INK = ink(SC), UMB = ink('#1D1210'), PEN = ink('#6E4C38');

const NU = 720, NV = 360;
function shellGeo(cut, back) {                                                       // cut = 잘라 낸 반각(라디안, 0 = 온전한 공). 카메라 쪽(+z)이 열린다
  const pos = [], lat = [], lon = [], gr = [], idx = [], a0 = cut, a1 = 2 * Math.PI - cut;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const la = Math.PI * (0.5 - j / NV), lo = lerp(a0, a1, i / NU), v = onSun(la, lo, 1); pos.push(v.x * RS, v.y * RS, v.z * RS); lat.push(la); lon.push(lo); gr.push(0.72); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; if (back) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map(v => v / RS), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx);
  const m = flatMat('#ffffff'); m.vertexColors = true; m.side = THREE.FrontSide; const G = group(), mesh = new THREE.Mesh(g, m); G.add(mesh);
  return {G, mesh, g, lat: Float32Array.from(lat), lon: Float32Array.from(lon), gr: Float32Array.from(gr), a0, a1, mag: new Float32Array(lat.length), dark: new Float32Array(lat.length)};
}
const SHELLS = new Map(), shellFor = (cut, back) => { const k = cut.toFixed(3) + (back ? 'b' : ''); if (!SHELLS.has(k)) SHELLS.set(k, shellGeo(cut, back)); return SHELLS.get(k); };
// ---- 무늬의 흐름: 쌀알무늬·플라스마 무늬를 자기력선과 같은 시계(T 일)·같은 식 omega(위도)로 끌고 간다 -------------------------------------------
// 무늬가 길게 늘어나 줄무늬가 되지 않게 세 벌을 P 일 동안씩 끌고 가며 번갈아 새로 넣는다(실제 쌀알도 몇 분~20분이면 새로 생긴다).
// 세 벌의 무게는 sin⁴, 퍼짐의 크기로 나누어 섞여도 대비가 출렁이지 않는다. 한 프레임에 무늬 크기만큼 움직이면 거꾸로 도는 듯 보이므로(마차 바퀴 현상)
// 빠를수록 잔무늬부터 흐린다(움직임 흐림과 같은 일).
const MU = 720, MV = 360;
const fieldMap = f => { const m = new Float32Array((MU + 1) * (MV + 1)); let a = 0, b = 0, n = 0; for (let j = 0; j <= MV; j++) for (let i = 0; i < MU; i++) { const la = Math.PI * (0.5 - j / MV), v = onSun(la, i / MU * 2 * Math.PI, 1), q = f(v.x, v.y, v.z), w = Math.cos(la); m[j * (MU + 1) + i] = q; a += q * w; b += q * q * w; n += w; } a /= n; b = Math.sqrt(b / n - a * a); for (let k = 0; k < m.length; k++) m[k] = (m[k] - a) / b; for (let j = 0; j <= MV; j++) m[j * (MU + 1) + MU] = m[j * (MU + 1)]; return m; };
const MAPF = fieldMap((x, y, z) => cells(x * 17 + 60, y * 17 + 60, z * 17 + 60)), MAPM = fieldMap((x, y, z) => cells(x * 7 + 40, y * 7 + 40, z * 7 + 40) + 0.5 * noise3(x * 9 + 70, y * 9 + 70, z * 9 + 70)), MAPC = fieldMap((x, y, z) => noise3(x * 3 + 20, y * 3 + 20, z * 3 + 20));
const LF = 0.075, LM_ = 0.18, LC = 0.66;                           // 무늬의 물결 길이(라디안): 쌀알, 중간, 큰 무늬
const blurOf = (d, l) => 1 - smooth((d / l - 0.14) / 0.40);
/** a = {rigid 통째로 돈 각, T 지난 날, rate 한 프레임의 날 수, rr 한 프레임에 통째로 도는 각, P 한 벌의 수명(일), disp(위도, 날) → [위도 밀림, 경도 밀림]} */
export const CLOCK = {adv: null};
export function grainer(a = {}) {
  CLOCK.adv = a;
  const T = a.T ?? 0, P = a.P ?? 30, rigid = a.rigid ?? 0, rate = a.rate ?? 0, rr = a.rr ?? 0, disp = a.disp, K = [0, 1, 2].map(k => { const x = T / P + 0.5 + k / 3, c = Math.floor(x), q = x - c; return {s: (q - 0.5) * P, w: Math.sin(Math.PI * q) ** 4, off: hash((c + (a.c0 ?? 0)) * 3 + k, 17, 5) * 2 * Math.PI}; }), nn = 1 / Math.sqrt(K.reduce((v, k) => v + k.w * k.w, 0));
  const out = [0, 0, 0];
  return (la, lo, fine = true) => { let f = 0, m = 0, c = 0; const D1 = disp ? disp(la, 1) : null, sh = disp ? D1[1] : M.shear(la, 1), dl = disp ? D1[0] : 0, d = Math.hypot((rr + sh * rate) * Math.cos(la), dl * rate), bf = fine ? blurOf(d, LF) : 0, bm = blurOf(d, LM_), bc = blurOf(d, LC);
    for (const k of K) { if (k.w < 0.004) continue; let u = (lo - rigid - sh * k.s + k.off) / (2 * Math.PI); u = (u - Math.floor(u)) * MU; const v = clamp((0.5 - (la - dl * k.s) / Math.PI) * MV, 0, MV - 0.001), i = u | 0, j = v | 0, x = u - i, y = v - j, o = j * (MU + 1) + i, w = k.w * nn, a0 = (1 - x) * (1 - y) * w, a1 = x * (1 - y) * w, a2 = (1 - x) * y * w, a3 = x * y * w, r = o + MU + 1;
      if (bf > 0.01) f += MAPF[o] * a0 + MAPF[o + 1] * a1 + MAPF[r] * a2 + MAPF[r + 1] * a3; if (bm > 0.01) m += MAPM[o] * a0 + MAPM[o + 1] * a1 + MAPM[r] * a2 + MAPM[r + 1] * a3; c += MAPC[o] * a0 + MAPC[o + 1] * a1 + MAPC[r] * a2 + MAPC[r + 1] * a3; }
    out[0] = f * bf; out[1] = m * bm; out[2] = c * bc; return out; };
}
/** 겉면의 결(옛 값과 같은 눈금: 평균 0.72) */
const skin = q => clamp(0.72 + 0.17 * q[0] + 0.15 * q[1] + 0.09 * q[2], 0, 1.35);
const plasma = q => 0.185 * q[1] + 0.07 * q[2];                    // 속: 쌀알은 겉면의 것이라 넣지 않는다
/** 겉면의 색: e = 밝기, m = 자기장(+ N) */
function skinColor(o, mu, g, m, kb, kt) { const e = clamp((0.06 + 0.90 * Math.pow(mu, 0.80)) * (0.84 + 0.20 * g) * kb), T = SUNR[(e * 255) | 0]; let r = T[0], q = T[1], b = T[2]; if (m > 0.02 || m < -0.02) { const w = Math.min(1, Math.abs(m)) * kt * smooth((Math.abs(m) + (g - 0.6) * 0.25) / 0.45), I = m > 0 ? N_INK : S_INK, l = 0.35 + 0.75 * e; r = lerp(r, I[0] * l, w); q = lerp(q, I[1] * l, w); b = lerp(b, I[2] * l, w); } o[0] = r; o[1] = q; o[2] = b; return e; }
const capMag = (cap, la, g) => cap ? cap[la > 0 ? 0 : 1] * smooth((Math.abs(la) / D2R + (g - 0.6) * 7 - 58) / 13) : 0;
/**
 * 태양 겉면. o.adv = 무늬의 흐름(grainer), o.spots = [{lat, lon, r, a}](lon 은 지금 경도),
 * o.blobs = [{lat, lon, sa, so, k}] 극성 얼룩(k > 0 = N), o.cap = [북, 남] 극의 자기장(−1..1), o.c 중심, o.s 배율
 */
const TMP = [0, 0, 0];
export function sun(o = {}) {
  const S = shellFor(0, false), {lat, lon, mag, dark, gr} = S, C = S.g.attributes.color, q0 = S.g.attributes.position.array, n = lat.length, c = o.c ?? vec(0, 0, 0), s = o.s ?? 1, G = grainer(o.adv); use(S.G);
  S.mesh.position.copy(c); S.mesh.scale.setScalar(s); S.mesh.updateMatrixWorld(true); mag.fill(0); dark.fill(0);
  const cx = cam.position.x - c.x, cy = cam.position.y - c.y, cz = cam.position.z - c.z, arr = C.array, kb = o.bright ?? 1, kt = o.tint ?? 0.85, MUs = S.mu ??= new Float32Array(n);
  for (let k = 0; k < n; k++) { const x = q0[k * 3], y = q0[k * 3 + 1], z = q0[k * 3 + 2], dx = cx - x * s, dy = cy - y * s, dz = cz - z * s, mu = (dx * x + dy * y + dz * z) / (Math.hypot(dx, dy, dz) * RS); MUs[k] = mu; if (mu > -0.03) gr[k] = skin(G(lat[k], lon[k])); }
  const near = (la, dla, f) => { const j0 = Math.max(0, Math.floor((0.5 - (la + dla) / Math.PI) * NV)), j1 = Math.min(NV, Math.ceil((0.5 - (la - dla) / Math.PI) * NV)); for (let j = j0; j <= j1; j++) for (let i = 0, k = j * (NU + 1); i <= NU; i++, k++) if (MUs[k] > -0.03) f(k); };
  const wrap = d => { d %= 2 * Math.PI; return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };
  for (const p of o.spots ?? []) if (p.a > 0.01) { const R = p.r, cl = Math.cos(p.lat); near(p.lat, R * 1.6, k => { const dx = wrap(lon[k] - p.lon) * cl, dy = lat[k] - p.lat; if (Math.abs(dx) > R * 1.6) return; const q = Math.hypot(dx, dy) / R * (1 + 0.32 * (noise3(dx / R * 3.2 + 40, dy / R * 3.2 + 40, p.r * 900) - 0.5)); const d = p.a * (q < 0.42 ? 1 : q < 1.14 ? lerp(1, 0.5, smooth((q - 0.42) / 0.16)) * (1 - smooth((q - 0.80) / 0.34)) : 0); if (d > dark[k]) dark[k] = d; }); }
  for (const b of o.blobs ?? []) if (Math.abs(b.k) > 0.01) near(b.lat, b.sa * 2.6, k => { const dy = (lat[k] - b.lat) / b.sa, dx = wrap(lon[k] - b.lon - (b.sh ?? 0) * (lat[k] - b.lat)) / b.so; mag[k] += b.k * Math.exp(-(dx * dx + dy * dy) / 2); });
  for (let k = 0; k < n; k++) { if (MUs[k] <= -0.03) continue; const g = gr[k], e = skinColor(TMP, Math.max(0, MUs[k]), g, mag[k] + capMag(o.cap, lat[k], g), kb, kt); let [r, q, b] = TMP;
    const d = dark[k]; if (d > 0.01) { const w = d > 0.5 ? 1 : d * 2, w2 = d > 0.5 ? smooth((d - 0.5) / 0.4) : 0, l = 0.5 + 0.6 * e; r = lerp(lerp(r, PEN[0] * l, w), UMB[0], w2); q = lerp(lerp(q, PEN[1] * l, w), UMB[1], w2); b = lerp(lerp(b, PEN[2] * l, w), UMB[2], w2); }
    arr[k * 3] = r; arr[k * 3 + 1] = q; arr[k * 3 + 2] = b; }
  C.needsUpdate = true;
}

// ---- 속이 비쳐 보이는 태양: 겉층(가장자리 고리) + 속 공(그 위에 자기력선이 감긴다) ----
// 겉층의 앞쪽 반구를 비치는 유리처럼: 가운데는 속이 보이고 비스듬할수록 겉면 색이 짙다. 렌더러에 정점 투명도가 없어 색으로 만든다:
// 화면의 한 점마다 시선이 겉면(앞)에 닿는 자리의 색을 구해, 속 공의 색과 섞는다. 고리도 앞쪽 겉면의 결이라 선과 같은 쪽으로 움직인다.
// 속 공 위에 비치는 결은 그 자리의 '속' 위도로 끌고 간다: 겉면의 위도(시선이 닿는 자리)를 쓰면 바로 밑의 선과 빠르기가 어긋난다(tools/track_check.mjs).
export const RL = 0.84;                                             // 선이 감기는 깊이(보기 좋게 고른 값 — 실제 깊이는 다툼이 있다: s21)
const CORE = (() => { const G = group(), NA = 480, NB = 240, pos = [], lat = [], lon = [], idx = []; for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) { const la = Math.PI * (0.5 - j / NB), lo = i / NA * 2 * Math.PI, v = onSun(la, lo, 1); pos.push(v.x, v.y, v.z); lat.push(la); lon.push(lo); }
  for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.slice(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); const m = flatMat('#ffffff'); m.vertexColors = true; m.side = THREE.FrontSide; const mesh = new THREE.Mesh(g, m); G.add(mesh); return {G, mesh, g, lat, lon}; })();
/** o.cap [북, 남], o.rl 속 공의 반지름 비율, o.adv 무늬의 흐름, o.solid 0..1 = 겉층이 불투명해진 정도(1 이면 sun() 과 같은 색) */
export function glassSun(o = {}) {
  const c = o.c ?? vec(0, 0, 0), s = o.s ?? 1, rl = o.rl ?? RL, R0 = RS * s, R = R0 * rl * 0.995, so = o.solid ?? 0, G = grainer(o.adv), px = cam.position.x - c.x, py = cam.position.y - c.y, pz = cam.position.z - c.z, CC_ = px * px + py * py + pz * pz - R0 * R0, F = [0, 0, 0];
  // 시선이 겉면의 앞쪽에 닿는 자리 → F 에 색, 돌려주는 값 = 겉면에서 본 각의 코사인
  const front = (x, y, z, gi, wi) => { let dx = x - px, dy = y - py, dz = z - pz; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; const b = px * dx + py * dy + pz * dz, h = Math.sqrt(Math.max(0, b * b - CC_)), t = -b - h, X = (px + dx * t) / R0, Y = clamp((py + dy * t) / R0, -1, 1), Z = (pz + dz * t) / R0, mu = Math.max(0, -(dx * X + dy * Y + dz * Z)), la = Math.asin(Y), g = wi >= 0.999 ? gi : lerp(skin(G(la, Math.atan2(X, Z))), gi, wi); skinColor(F, mu, g, capMag(o.cap, la, g), 1, 0.85); return mu; };
  const S = shellFor(0, true); use(S.G); S.mesh.position.copy(c); S.mesh.scale.setScalar(s); { const q = S.g.attributes.position.array, A = S.g.attributes.color.array; for (let k = 0; k < q.length; k += 3) { const x = q[k] * s, y = q[k + 1] * s, z = q[k + 2] * s, dx = px - x, dy = py - y, dz = pz - z, mu = (dx * x + dy * y + dz * z) / (Math.hypot(dx, dy, dz) * R0); if (mu > 0.03 || mu < -0.80) continue; const rho = Math.sqrt(1 - mu * mu); front(x, y, z, 0.72, (1 - so) * (1 - smooth((rho - rl) / (0.55 * (1 - rl))))); A[k] = F[0]; A[k + 1] = F[1]; A[k + 2] = F[2]; } S.g.attributes.color.needsUpdate = true; }
  use(CORE.G); const p = CORE.g.attributes.position.array, C = CORE.g.attributes.color.array;
  for (let k = 0, i = 0; k < p.length; k += 3, i++) { const x = p[k], y = p[k + 1], z = p[k + 2], dx = px - x * R, dy = py - y * R, dz = pz - z * R, mu = (dx * x + dy * y + dz * z) / Math.hypot(dx, dy, dz); if (mu < -0.03) continue;
    const q0 = G(CORE.lat[i], CORE.lon[i]), pl = plasma(q0), ms = front(x * R, y * R, z * R, lerp(0.72, skin(q0), smooth(mu / 0.32)), 1 - so), A = lerp(clamp(0.05 + 0.82 * smooth((0.80 - ms) / 0.26)), 1, so); let r = F[0], q = F[1], b = F[2];
    if (A < 0.995) { const T = INNR[(clamp(0.16 + 0.72 * Math.max(0, mu) + pl) * 255) | 0]; let u = T[0], v = T[1], w = T[2]; if (o.cap) { const la = CORE.lat[i], m = o.cap[y > 0 ? 0 : 1], f = 0.62 * Math.min(1, Math.abs(m)) * smooth((Math.abs(la) / D2R - 58) / 13); if (f > 0.004) { const I = m > 0 ? N_INK : S_INK, l = 0.35 + 0.5 * mu; u = lerp(u, I[0] * l, f); v = lerp(v, I[1] * l, f); w = lerp(w, I[2] * l, f); } } r = lerp(u, r, A); q = lerp(v, q, A); b = lerp(w, b, A); }
    C[k] = r; C[k + 1] = q; C[k + 2] = b; }
  CORE.g.attributes.color.needsUpdate = true; CORE.mesh.position.copy(c); CORE.mesh.scale.setScalar(R);
}

// ---- 감기는 자기력선(속) ----
export const FIELD = '#F3EADB', FIELDLOW = '#A89C94';
/** n 가닥, T 일 동안 감김. rf = 놓인 깊이(반지름 비율), rot = 전체 돌아간 각 */
export function windLines(T, o = {}) {
  if (DBG.noLines) return;
  const n = o.n ?? 7, r = (o.rf ?? RL) * RS * (o.s ?? 1), c = o.c ?? vec(0, 0, 0), rot = o.rot ?? 0, a = o.a ?? 1, w = o.w ?? 2.8, LM = 87 * D2R, R1 = ramp(o.color ?? FIELD), g0 = M.gain(35 * D2R, M.TW);
  const tot = Math.abs(M.shear(0, T) - M.shear(LM, T)), N = Math.round(120 + tot * 46);
  const L = []; let len = 0, pl = -LM; for (let i = 0; i <= N; i++) { const q = i / N * 2 - 1, la = LM * q; L.push(la); }
  for (let m = 0; m < n; m++) { const ph = rot + m / n * 2 * Math.PI; let P = null, pa = 0; for (let i = 0; i <= N; i++) { const la = L[i], lo = ph + M.shear(la, T), v = onSun(la, lo, r), k = M.gain(la, T) / g0, mu = Math.max(0, -(v.x * FWD.x + v.y * FWD.y + v.z * FWD.z) / r), al = a * lerp(0.12, 1, smooth(mu / 0.8)) * clamp(0.40 + 0.6 * smooth(k * 1.25)) * lerp(1, 0.10, smooth((Math.abs(la) / D2R - 44) / 28)); v.add(c); if (P) lines.seg(P.x, P.y, P.z, v.x, v.y, v.z, w * lerp(1, 1.25, smooth(k)), R1[Math.round(clamp(pa) * 64)], R1[Math.round(clamp(al) * 64)]); P = v; pa = al; } }
}
/** 겉의 큰 자기력선: 쌍극자 r = L cos²λ. pol = 북극의 극성(+1 N), 세기 a. 겉면(반지름 1)에서 나와 멀리서 스러진다 */
export function outerLines(a, o = {}) { if (a < 0.02) return; const c = o.c ?? vec(0, 0, 0), s = (o.s ?? 1) * RS, n = o.n ?? 8, rot = o.rot ?? 0.2; for (const Lm of o.L ?? [3.4, 6]) { const l0 = Math.acos(Math.sqrt(1 / Lm)); for (let m = 0; m < n; m++) { const lo = rot + (m + (Lm > 4 ? 0.5 : 0)) / n * 2 * Math.PI, P = [], A = []; { let d = (lo - (o.ry ?? 0)) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (o.cut && Math.abs(d) < o.cut + 0.06) continue; } for (let i = 0; i <= 90; i++) { const la = l0 * (1 - i / 45), r = Lm * Math.cos(la) ** 2; P.push(onSun(la, lo, r * s).add(c)); A.push(a * 0.8 * (1 - smooth((r - 1.0) / 1.25))); } polyline(P, o.w ?? 2.4, o.color ?? FIELD, q => A[Math.round(q * 90)]); } } }

// ---- 흑점 짝 위의 고리: 두 발이 흑점 한가운데에 붙는다 ----
export function loops(la1, lo1, la2, lo2, h, a, o = {}) { if (a < 0.02 || h < 0.01) return; const s = (o.s ?? 1) * RS, c = o.c ?? vec(0, 0, 0), A = onSun(la1, lo1, 1), B = onSun(la2, lo2, 1), mid = A.clone().add(B).normalize(), side = B.clone().sub(A).cross(mid).normalize(), k = o.n ?? 5; a *= smooth((-mid.dot(FWD) - (o.limb ?? 0.22)) / (o.limbW ?? 0.22)); if (a < 0.02) return; for (let i = 0; i < k; i++) { const u = k > 1 ? i / (k - 1) * 2 - 1 : 0, hh = h * (1 - 0.32 * Math.abs(u)) , P = []; for (let j = 0; j <= 40; j++) { const q = j / 40, e = Math.sin(Math.PI * q), v = A.clone().lerp(B, lerp(q, 0.5 - 0.5 * Math.cos(Math.PI * q), 0.35)).normalize().addScaledVector(side, u * h * 0.34 * e); v.normalize().multiplyScalar(1.002 + hh * e); P.push(v.multiplyScalar(s).add(c)); } polyline(P, o.w ?? 2.6, o.color ?? FIELD, a); } }

// ---- 위도 띠, 자오선 ----
export function parallel(la, a, o = {}) { const P = []; for (let i = 0; i <= 180; i++) P.push(onSun(la, i / 180 * 2 * Math.PI, RS * (o.r ?? 1.004) * (o.s ?? 1)).add(o.c ?? vec(0, 0, 0))); polyline(P, o.w ?? 3, o.color ?? NC, a); }

// ---- 기본 덩어리 ----
const SPH = new THREE.SphereGeometry(1, 40, 26), CYL = new THREE.CylinderGeometry(1, 1, 1, 48), CONE = new THREE.ConeGeometry(1, 1, 40), BOX = new THREE.BoxGeometry(1, 1, 1);
const BALLS = pool(900, () => new THREE.Mesh(SPH, mat('#ffffff'))), BOXES = pool(500, () => new THREE.Mesh(BOX, mat('#ffffff'))), CYLS = pool(120, () => new THREE.Mesh(CYL, mat('#ffffff'))), CONES = pool(60, () => new THREE.Mesh(CONE, mat('#ffffff')));
const set = (m, c, o) => { m.material.color.set(c); m.material.roughness = o.rough ?? 0.7; m.material.opacity = o.a ?? 1; m.material.transparent = (o.a ?? 1) < 0.999; return m; };
export function ball(p, r, c, o = {}) { const m = BALLS.next(); if (!m) return; m.position.copy(p); m.scale.setScalar(r); return set(m, c, o); }
export function box(p, s, c, o = {}) { const m = BOXES.next(); if (!m) return; m.position.copy(p); m.scale.set(...s); m.rotation.set(0, 0, 0); return set(m, c, o); }
const Yv = vec(0, 1, 0);
export function cyl(a, b, r, c, o = {}) { const m = CYLS.next(); if (!m) return; const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yv, d.normalize()); m.scale.set(r, l, r); return set(m, c, o); }
export function arrow3(a, b, r, c, o = {}) { const d = b.clone().sub(a), l = d.length(); if (l < 1e-3) return; d.normalize(); const h = Math.min(l * 0.5, r * 4.2), e = b.clone().addScaledVector(d, -h); cyl(a, e, r, c, o); const m = CONES.next(); if (!m) return; m.position.copy(e).addScaledVector(d, h / 2); m.quaternion.setFromUnitVectors(Yv, d); m.scale.set(r * 2.3, h, r * 2.3); set(m, c, o); }
/** 점 목록을 따라가는 화살(적도의 도는 방향) */
export function arcArrow(P, r, c, o = {}) { for (let i = 1; i < P.length - 6; i++) cyl(P[i - 1], P[i], r, c, o); const a = P[P.length - 7], b = P[P.length - 1], d = b.clone().sub(a), l = d.length(); d.normalize(); const m = CONES.next(); if (!m) return; m.position.copy(a).addScaledVector(d, l / 2); m.quaternion.setFromUnitVectors(Yv, d); m.scale.set(r * 2.6, l, r * 2.6); set(m, c, o); }

// ---- 빛 알갱이(올라오는 열, 흐름) ----
const GLOWB = pool(500, () => new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), glowMat('#ffffff', 1)));
export function spark(p, r, color, k) { if (k < 0.01) return; const m = GLOWB.next(); if (!m) return; m.position.copy(p); m.scale.setScalar(r); m.material.color.setRGB(...glowInk(color, k)); }

// ---- 나침반: 판, 테, 눈금, 바늘 ----
const COMP = pool(1, () => { const G = new THREE.Group(), add = (g, c, f, o = {}) => { const m = new THREE.Mesh(g, mat(c, {roughness: o.r ?? 0.7})); f(m); (o.to ?? G).add(m); return m; };
  add(CYL, '#7C6A55', m => { m.rotation.x = Math.PI / 2; m.scale.set(1.12, 0.22, 1.12); m.position.z = -0.06; }); add(CYL, '#DAD3C4', m => { m.rotation.x = Math.PI / 2; m.scale.set(1, 0.04, 1); m.position.z = 0.06; }); add(new THREE.TorusGeometry(1.06, 0.085, 18, 80), '#94805F', m => { m.position.z = 0.1; }, {r: 0.5});
  for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18, L = i % 9 ? 0.09 : 0.2; add(BOX, '#3A3C42', m => { m.scale.set(i % 9 ? 0.016 : 0.045, L, 0.02); m.position.set(Math.sin(a) * (0.94 - L / 2), Math.cos(a) * (0.94 - L / 2), 0.09); m.rotation.z = -a; }); }
  const H = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(-0.13, 0); sh.lineTo(0, 0.74); sh.lineTo(0.13, 0); sh.closePath(); const ng = new THREE.ExtrudeGeometry(sh, {depth: 0.05, bevelEnabled: false}); add(ng, '#C9491F', m => { m.position.z = 0.13; }, {to: H}); add(ng, '#4C535E', m => { m.rotation.z = Math.PI; m.position.z = 0.13; }, {to: H}); add(CYL, '#B9A57E', m => { m.rotation.x = Math.PI / 2; m.scale.set(0.09, 0.12, 0.09); m.position.z = 0.18; }, {to: H, r: 0.4}); G.add(H); G.userData.needle = H; return G; });
export function compass(p, r, ang, tilt = -24) { const g = COMP.next(); g.position.copy(p); g.scale.setScalar(r); g.quaternion.copy(cam.quaternion); g.rotateX(tilt * D2R); g.userData.needle.rotation.z = ang; return g; }

// ---------------------------------------------------------------------------------------------------
// 표면 덩어리(확대): 윗면 y = 0 이 태양 표면, 앞면 z = zf 가 잘린 면. 흑점·식은 자리는 정점 색으로
// ---------------------------------------------------------------------------------------------------
export const BLK = {x: 3.5, zb: -2.4, yb: -3.0};
const BT = 260, BZ = 130, BY = 130;
const BLOCK = (() => { const G = group(), mk = (a, b) => { const g = new THREE.BufferGeometry(), n = (a + 1) * (b + 1); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const N = new Float32Array(n * 3); for (let i = 2; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const idx = []; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * (a + 1) + i, q = p + a + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } g.setIndex(idx); const m = flatMat('#ffffff'); m.vertexColors = true; m.side = THREE.DoubleSide; const M_ = new THREE.Mesh(g, m); G.add(M_); return g; }; return {G, top: mk(BT, BZ), front: mk(BT, BY), side: mk(BZ, BY), side2: mk(BZ, BY)}; })();
const BGR = (() => { const o = new Float32Array((BT + 1) * (BZ + 1)); return {o, zf: null}; })();
const TOPR = rampOf([[0, '#5C4334'], [0.4, '#A5866A'], [1, '#EAD8B8']]), SIDR = rampOf([[0, '#2E1D1C'], [0.4, '#5E3A2E'], [0.75, '#9A6547'], [1, '#D8B48A']]), CLD = ink('#3E3A44');
/** spots: [{x, z, r, a}], cool: a = 0..1 식은 깊이의 세기, tt = 대류가 흐르는 시각 */
export function block(zf, spots, cool, tt) {
  use(BLOCK.G); const {x: X, zb, yb} = BLK, edge = x => 1 - 0.75 * smooth((Math.abs(x) - X * 0.62) / (X * 0.38));
  { const P = BLOCK.top.attributes.position.array, C = BLOCK.top.attributes.color.array; let k = 0, i0 = 0; for (let j = 0; j <= BZ; j++) for (let i = 0; i <= BT; i++, k += 3, i0++) { const x = lerp(-X, X, i / BT), z = lerp(zb, zf, j / BZ); P[k] = x; P[k + 1] = 0; P[k + 2] = z; const g = cells(x * 3.1 + 50, tt * 0.22 + 7, z * 3.1 + 50); let e = 0.32 + 0.62 * g, d = 0; for (const s of spots) { const q = Math.hypot(x - s.x, z - s.z) / s.r * (1 + 0.12 * (g - 0.5)); d = Math.max(d, s.a * (q < 1.1 ? (q < 0.52 ? 1 : lerp(1, 0.45, smooth((q - 0.5) / 0.1)) * (1 - smooth((q - 0.92) / 0.16))) : 0)); }
      e *= edge(x) * lerp(1, 0.5, smooth((-z - 1) / 1.6)); const T = TOPR[(clamp(e) * 255) | 0]; const st = 0.75 + 0.35 * noise3(Math.atan2(z, x) * 22 + 30, Math.hypot(x, z), 3); for (let c = 0; c < 3; c++) { const pen = PEN[c] * st, a = d > 0.5 ? 1 : d * 2, b = d > 0.5 ? smooth((d - 0.5) / 0.4) : 0; C[k + c] = lerp(lerp(T[c], pen, a), UMB[c], b); } } BLOCK.top.attributes.position.needsUpdate = BLOCK.top.attributes.color.needsUpdate = true; }
  const wall = (g, f, a, b) => { const P = g.attributes.position.array, C = g.attributes.color.array; let k = 0; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++, k += 3) { const [x, y, z] = f(i / a, j / b); P[k] = x; P[k + 1] = y; P[k + 2] = z; const q = 1 - y / yb, w = noise3(x * 1.3 + 20, y * 1.5 + 20 - tt * 0.25, z * 1.3 + 20) * 0.6 + noise3(x * 3.4 + 9, y * 3.4 + 9 - tt * 0.4, z * 3 + 9) * 0.4; let e = clamp(q * 0.8 + 0.08 + (w - 0.5) * 0.55) * edge(x), cc = 0; for (const s of spots) { const dz = Math.abs(z - s.z); cc = Math.max(cc, cool * s.a * Math.exp(-(((x - s.x) / (s.r * 0.85)) ** 2) * 1.6) * smooth(1.25 - dz / s.r) * (1 - smooth((-y - 0.4) / 1.3))); } const T = SIDR[(e * 255) | 0]; for (let c = 0; c < 3; c++) C[k + c] = lerp(T[c], CLD[c], cc * 0.85); } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; };
  wall(BLOCK.front, (u, v) => [lerp(-X, X, u), yb * v, zf], BT, BY); wall(BLOCK.side, (u, v) => [-X, yb * v, lerp(zb, zf, u)], BZ, BY); wall(BLOCK.side2, (u, v) => [X, yb * v, lerp(zb, zf, u)], BZ, BY);
}
// ---- 자기장 다발: 가닥마다 매 프레임 관을 새로 만든다(무광) ----
const TS = 150, TR = 10;
const TUBES = pool(12, () => { const g = new THREE.BufferGeometry(), n = (TS + 1) * TR; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); const idx = []; for (let i = 0; i < TS; i++) for (let j = 0; j < TR; j++) { const a = i * TR + j, b = i * TR + (j + 1) % TR; idx.push(a, b, a + TR, b, b + TR, a + TR); } g.setIndex(idx); return new THREE.Mesh(g, mat('#ffffff', {roughness: 0.6, side: THREE.DoubleSide})); });
/** f(u 0..1) → Vector3, 반지름 r */
export function tube(f, r, color, o = {}) { const m = TUBES.next(); if (!m) return; const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, pts = Array.from({length: TS + 1}, (_, i) => f(i / TS)); let k = 0; for (let i = 0; i <= TS; i++) { const d = pts[Math.min(TS, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), z = vec(0, 0, 1), b = z.clone().cross(d).normalize(), n = d.clone().cross(b); for (let j = 0; j < TR; j++, k += 3) { const a = j / TR * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a), nx = b.x * x + n.x * y, ny = b.y * x + n.y * y, nz = b.z * x + n.z * y; P[k] = pts[i].x + nx * r; P[k + 1] = pts[i].y + ny * r; P[k + 2] = pts[i].z + nz * r; N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; } } m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true; m.geometry.computeBoundingSphere(); set(m, color, o); }

/** 화면 자리 (px, py) 를 지나는 시선 위에서 카메라부터 d 만큼 떨어진 점 */
export function atPx(px, py, d) { return cam.position.clone().addScaledVector(FWD, d).addScaledVector(RIGHT, (px - 540) * PXK * d).addScaledVector(UP, -(py - 960) * PXK * d); }
/** 면에 붙은 짧은 선(표면의 흐름) */
export function dash(la0, la1, lo, a, w = 4, color = '#F3EADB') { const P = []; for (let i = 0; i <= 10; i++) P.push(onSun(lerp(la0, la1, i / 10), lo, RS * 1.006)); polyline(P, w, color, q => a * q); }
/** 표면의 흐름 화살(극 쪽): 줄기와 갈매기 머리 */
export function flow(la0, la1, lo, a, w = 5, color = '#FFF6E6') { const r = RS * 1.008, d = Math.sign(la1 - la0) * 3.4 * D2R, k = 1 / Math.max(0.3, Math.cos(la1)); dash(la0, la1, lo, a, w, color); polyline([onSun(la1 - d, lo - Math.abs(d) * 0.8 * k, r), onSun(la1, lo, r), onSun(la1 - d, lo + Math.abs(d) * 0.8 * k, r)], w, color, a); }

/** 태양 둘레의 은은한 빛(2D, 3D 앞에 그린다): 태양은 스스로 빛나는 천체라 가장자리 바깥이 조금 밝다 */
export function halo(stage, c = vec(0, 0, 0), s = 1, a = 1) { const [x, y] = project(c), [x1] = project(c.clone().addScaledVector(RIGHT, RS * s)), R = Math.abs(x1 - x), g = stage.ctx.createRadialGradient(x, y, R * 0.92, x, y, R * 1.55); g.addColorStop(0, `rgba(255,168,84,${0.30 * a})`); g.addColorStop(0.25, `rgba(240,140,64,${0.12 * a})`); g.addColorStop(1, 'rgba(240,140,64,0)'); stage.ctx.fillStyle = g; stage.ctx.fillRect(0, 0, 1080, 1920); }
