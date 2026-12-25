// 120 이중 슬릿 — 3D 무대. 93 원자 모형 world3d.mjs 를 옮겨 와 이 편의 물체를 더했다(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 유리판·틈 판·물결 면·분자(공·막대)·진공 관·나트륨 덩어리·야구공·확률 곡선·빛줄기·점은 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·이름표·계기 눈금·자막만 2D(scenes.mjs).
// 좌표: 세계 단위 1 = 화면 약 100 px(zoom 1). 무대는 x 오른쪽, y 위, z 앞(보는 쪽). 틈 판 z = ZS, 유리판 z = ZG(뒤), 물결 면은 y = 0 의 수평면.
// view() 는 한 점(target)을 화면의 정한 자리에 붙인 채 카메라를 돌린다. 화각을 좁게(14°) 두어 앞뒤 물체가 모두 또렷하다(피사계 심도 흐림 작게).
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘): 빛(영의 실험·레이저·달궈진 분자가 낸 빛)과, 레이저를 받아 빛나는 분자의 점. 나머지는 무광.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import * as M from './model.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const vec = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, q) => a + (b - a) * q;

export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(14, 1080 / 1920, 1, 400);
const RIGHT = vec(1, 0, 0), UP = vec(0, 1, 0);
/** 카메라: target(세계 점)을 화면 자리 at([x, y] px)에 둔 채 yaw·pitch 로 돌리고 zoom 배로 다가간다. 그림자·심도 초점은 z = 0 면. */
export function view(yaw, pitch, target, at = [540, 840], zoom = 1, fov = 14) {
  cam.fov = fov; cam.updateProjectionMatrix();
  const dist = 9.6 / Math.tan(fov / 2 * D2R) / zoom;
  const dir = vec(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(target).addScaledVector(dir, dist); cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
  cam.position.addScaledVector(RIGHT, -(at[0] - 540) * U / zoom).addScaledVector(UP, -(960 - at[1]) * U / zoom); cam.updateMatrixWorld(true);
  px1 = 1 / zoom;
}
/** 카메라가 보는 방향 */
export const viewDir = () => cam.getWorldDirection(vec(0, 0, 0));
let px1 = 1;   // 화면 1 px 이 세계에서 몇 배인지(점·막대 굵기를 화면 px 로 주려고)

const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
let USED = new Set();
const use = g => { USED.add(g); g.visible = true; };
const PC = new THREE.PerspectiveCamera(14, 1080 / 1920, 1, 400);
/** 3D 점 → 화면 px [x, y]. view() 뒤에 쓴다. */
export function project(v) {
  PC.fov = cam.fov; PC.updateProjectionMatrix(); PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true);
  const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}

// ---- 색: 렌더러의 톤 매핑(AgX, soft3d hq)을 거꾸로 풀어 평평한 색이 화면에 의도한 sRGB 그대로 나오게 -----------------------------
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const enc = v => { const c = clamp(v); return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
const agxC = x => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
function agx([r, g, b]) {
  r *= 1.25; g *= 1.25; b *= 1.25;
  const lg = v => (Math.min(4.026069, Math.max(-12.47393, Math.log2(Math.max(v, 1e-10)))) + 12.47393) / 16.499, pw = v => Math.pow(Math.max(agxC(lg(v)), 0), 1.15);
  let a = pw(0.842479 * r + 0.0784336 * g + 0.0792237 * b), c = pw(0.0423282 * r + 0.8784686 * g + 0.0791662 * b), d = pw(0.0423757 * r + 0.0784336 * g + 0.8791430 * b);
  const l = 0.2126 * a + 0.7152 * c + 0.0722 * d; a = l + (a - l) * 1.6; c = l + (c - l) * 1.6; d = l + (d - l) * 1.6;
  return [1.196879 * a - 0.0980209 * c - 0.0990297 * d, -0.0528969 * a + 1.1519031 * c - 0.0989612 * d, -0.0529716 * a - 0.0980435 * c + 1.1510737 * d].map(v => enc(Math.pow(Math.max(v, 0), 2.2)));
}
export const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const CC = new Map();
/** 화면에 그대로 보일 색 → [r, g, b] 선형(톤 매핑 전). */
export function ink(h) {
  let v = CC.get(h); if (v) return v;
  const t = hex3(h).map(s => s2l(Math.max(0.02, s))); v = t.slice();
  for (let i = 0; i < 80; i++) { const o = agx(v).map(s2l); v = v.map((x, k) => clamp(x * Math.pow((t[k] + 1e-4) / (o[k] + 1e-4), 0.6), 1e-5, 12)); }
  CC.set(h, v); return v;
}
/** 빛(더해지는 색) — 선형 색. */
export const glowInk = (h, k = 1) => hex3(h).map(s => s2l(s) * k);
const mixInk = (a, b, q) => a.map((x, i) => lerp(x, b[i], q));

// ---- 물건 창고(프레임마다 비우고 다시 놓는다) ---------------------------------------------------------------------------
const POOLS = [];
function pool(n, make) {
  const G = group('pool' + POOLS.length), items = Array.from({length: n}, () => { const m = make(); m.visible = false; G.add(m); return m; });
  const P = {k: 0, next() { use(G); return P.k < items.length ? items[P.k++] : null; }, reset() { for (let i = 0; i < P.k; i++) items[i].visible = false; P.k = 0; }};
  POOLS.push(P); return P;
}
/** 프레임 시작: 모두 비우기. view() 뒤, 물체를 놓기 전에 부른다. */
export function reset() { for (const g of USED) g.visible = false; USED = new Set(); for (const p of POOLS) p.reset(); for (const c of DISCS) c.k = 0; }
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. 위·아래 끝 feather px 은 바탕으로 녹여 잘린 선이 보이지 않게. */
export function draw(stage, o = {}) {
  for (const c of DISCS) c.end();
  const rect = o.rect ?? [0, 420, 1080, 840], [rx, ry, rw, rh] = rect, [ft, fb] = o.feather ?? [40, 40], ctx = stage.ctx;
  const S = [[ry, ft, 1], [ry + rh - fb, fb, -1]].filter(q => q[1] > 0).map(([y, h, dir]) => ({y, h, dir, img: ctx.getImageData(rx, y, rw, h)}));
  const r = drawThree(stage, scene, cam, {...o, rect});
  for (const s of S) { const now = ctx.getImageData(rx, s.y, rw, s.h), a = s.img.data, b = now.data;
    for (let y = 0; y < s.h; y++) { let q = (y + 0.5) / s.h; if (s.dir < 0) q = 1 - q; q = q * q * (3 - 2 * q); for (let x = 0; x < rw; x++) { const i = (y * rw + x) * 4; b[i] = lerp(a[i], b[i], q); b[i + 1] = lerp(a[i + 1], b[i + 1], q); b[i + 2] = lerp(a[i + 2], b[i + 2], q); } }
    ctx.putImageData(now, rx, s.y); }
  return r;
}

// ---- 둥근 점 무리: 카메라를 보는 작은 원판 n 개를 한 메시로. 빛(additive)은 가운데가 밝고 가장자리로 스러진다 ----------------------------
const DISCS = [];
class Discs {
  constructor(n, material, soft, seg = 8, lift = 0) {
    Object.assign(this, {n, soft, seg, lift, k: 0});
    const vs = this.vs = soft ? 1 + 2 * seg : 1 + seg, tr = soft ? 3 * seg : seg, g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * vs * 3); this.col = new Float32Array(n * vs * 3); const nor = new Float32Array(n * vs * 3); for (let i = 2; i < nor.length; i += 3) nor[i] = 1;
    const idx = new Uint32Array(n * tr * 3);
    for (let i = 0; i < n; i++) { const b = i * vs; let q = i * tr * 3; for (let s = 0; s < seg; s++) { const s1 = (s + 1) % seg; idx.set([b, b + 1 + s, b + 1 + s1], q); q += 3; if (soft) { idx.set([b + 1 + s, b + 1 + seg + s, b + 1 + seg + s1, b + 1 + s, b + 1 + seg + s1, b + 1 + s1], q); q += 6; } } }
    this.ti = tr * 3; this.idx = idx;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 0.5); this.g = g; material.vertexColors = true;
    this.mesh = new THREE.Mesh(g, material); this.G = group('disc' + DISCS.length); this.G.add(this.mesh); DISCS.push(this);
    this.cs = Array.from({length: seg}, (_, s) => [Math.cos(2 * Math.PI * s / seg), Math.sin(2 * Math.PI * s / seg)]);
  }
  /** 점: 세계 (x, y, z), 반지름 r(화면 px), 색 c(선형). */
  add(x, y, z, r, c) {
    if (this.k >= this.n) return; use(this.G); const o = this.k++ * this.vs * 3, p = this.pos, q = this.col, s = r * U * px1;
    if (this.lift) { const d = this.lift; x += (cam.position.x - x) * d; y += (cam.position.y - y) * d; z += (cam.position.z - z) * d; }
    p[o] = x; p[o + 1] = y; p[o + 2] = z; q[o] = c[0]; q[o + 1] = c[1]; q[o + 2] = c[2];
    const ringAt = (j, k, f) => { for (let i = 0; i < this.seg; i++) { const [cx, cy] = this.cs[i], e = o + (j + i) * 3, a = cx * s * k, b = cy * s * k; p[e] = x + RIGHT.x * a + UP.x * b; p[e + 1] = y + RIGHT.y * a + UP.y * b; p[e + 2] = z + RIGHT.z * a + UP.z * b; q[e] = c[0] * f; q[e + 1] = c[1] * f; q[e + 2] = c[2] * f; } };
    if (this.soft) { ringAt(1, 0.45, 0.62); ringAt(1 + this.seg, 1, 0); } else ringAt(1, 1, 1);
  }
  end() { this.g.setIndex(new THREE.BufferAttribute(this.idx.subarray(0, this.k * this.ti), 1)); }
}
/** 빛나는 점(레이저를 받아 빛나는 분자, 빛 알갱이) */
export const glows = new Discs(9000, glowMat('#ffffff', 1), true, 8, 0.0006);
const pools_ = new Discs(4, glowMat('#ffffff', 1), true, 48);
/** 유리 면에 비친 둥근 빛(빛): 유리판과 나란한 원판, 반지름 R(세계 단위) */
export function lightPool(x, y, z, R, c) { const r = RIGHT.clone(), u = UP.clone(); RIGHT.set(1, 0, 0); UP.set(0, 1, 0); for (const [k, a] of [[1, 0.5], [0.6, 0.5]]) pools_.add(x, y, z, R * k / (U * px1), c.map(v => v * a)); RIGHT.copy(r); UP.copy(u); }
/** 무광 점(유리에 붙었지만 아직 빛을 받지 않은 분자) */
export const motes = new Discs(9000, flatMat('#ffffff'), false, 8, 0.0006);

// ---- 공·고리·막대·판 -------------------------------------------------------------------------------------------------
const sphere = new THREE.SphereGeometry(1, 40, 28), sphereHi = new THREE.SphereGeometry(1, 128, 84);
const BALLS = pool(80, () => new THREE.Mesh(sphere, mat('#ffffff', {roughness: 0.6})));
/** 공: 세계 점 p, 반지름 r(세계 단위), 색, 진하기. */
export function ball(p, r, color, a = 1, o = {}) {
  if (a <= 0.01 || r <= 0) return null; const m = BALLS.next(); if (!m) return null;
  m.visible = true; m.geometry = o.hi ? sphereHi : sphere; m.position.copy(p); m.scale.setScalar(r); m.material.color.set(color); m.material.roughness = o.rough ?? 0.6;
  m.material.opacity = a; m.material.transparent = a < 0.999; return m;
}
const TCACHE = new Map();
function torusFor(R, w) { const key = Math.round(R * 100) + ':' + Math.round(w * 400); let g = TCACHE.get(key); if (!g) { g = new THREE.TorusGeometry(Math.round(R * 100) / 100, Math.max(0.0025, Math.round(w * 400) / 800), 8, 120); TCACHE.set(key, g); if (TCACHE.size > 400) TCACHE.delete(TCACHE.keys().next().value); } return g; }
const RINGS = pool(24, () => new THREE.Mesh(sphere, mat('#ffffff'))), GRINGS = pool(24, () => new THREE.Mesh(sphere, glowMat('#ffffff', 1)));
/** 고리: 중심 p, 반지름 R, 굵기 w(세계 단위), 색, 진하기, 회전(도). lit = 빛 */
export function ring(p, R, w, color, a = 1, rot = [0, 0, 0], lit = false) {
  if (a <= 0.01 || R < 0.01) return null; const m = (lit ? GRINGS : RINGS).next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.geometry = torusFor(R, w); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  if (lit) m.material.color.setRGB(...glowInk(color, a)); else { m.material.color.set(color); m.material.roughness = 0.55; m.material.opacity = clamp(a); m.material.transparent = a < 0.999; }
  return m;
}
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, false), Yax = vec(0, 1, 0), RODS = pool(1600, () => new THREE.Mesh(unitCyl, flatMat('#ffffff'))), RM = new Map();
function rodMat(color, a, kind) {
  const q = Math.round(clamp(a, 0, 3) * 40) / 40, key = color + '|' + q + '|' + kind; let m = RM.get(key); if (m) return m;
  if (kind === 'glow') { m = glowMat('#ffffff', 1); m.color.setRGB(...glowInk(color, q)); }
  else if (kind === 'mat') m = mat(color, {roughness: 0.55, opacity: q});
  else { m = flatMat('#ffffff', {opacity: q}); m.color.setRGB(...ink(color)); m.side = THREE.FrontSide; }
  RM.set(key, m); return m;
}
/** 막대 a → b(세계 점), 굵기 w(화면 px), 색, 진하기. kind = 'flat' | 'mat' | 'glow' */
export function rod(a, b, w, color, al = 1, kind = 'flat') {
  if (al <= 0.02) return; const m = RODS.next(); if (!m) return;
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); if (len < 1e-5) return;
  m.visible = true; m.material = rodMat(color, al, kind); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yax, d.normalize()); m.scale.set(w * U * px1, len, w * U * px1);
}
export function polyline(pts, w, color, a = 1, kind = 'flat') { for (let i = 1; i < pts.length; i++) rod(pts[i - 1], pts[i], w, color, a, kind); }
const boxG = new THREE.BoxGeometry(1, 1, 1), SLABS = pool(60, () => new THREE.Mesh(boxG, mat('#ffffff', {roughness: 0.8})));
/** 판: 중심 p, 크기 w·h·d(세계 단위). */
export function slab(p, w, h, d, color, a = 1, o = {}) {
  if (a <= 0.01) return null; const m = SLABS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(w, h, d); m.rotation.set((o.rx ?? 0) * D2R, (o.ry ?? 0) * D2R, (o.rz ?? 0) * D2R);
  m.material.color.set(color); m.material.roughness = o.rough ?? 0.7; m.material.metalness = o.metal ?? 0; m.material.opacity = a; m.material.transparent = a < 0.999; m.userData.sortBias = o.bias ?? 0;
  return m;
}

// ---- 물결 면: 수평면의 격자 메시, 높이 = u. 색은 골(짙은 남색) → 마루(하늘색) ----------------------------------------------------
class Sheet {
  constructor(nx, nz, glow = false) {
    Object.assign(this, {nx, nz, glow}); const n = (nx + 1) * (nz + 1), g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.h = new Float32Array(n); this.w = new Float32Array(n);
    const idx = new Uint32Array(nx * nz * 6); let q = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6; }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 5); const m = glow ? glowMat('#ffffff', 1) : mat('#ffffff', {roughness: 0.78, metalness: 0.85, vertexColors: true, side: THREE.DoubleSide}); m.vertexColors = true;
    this.mesh = new THREE.Mesh(g, m); this.G = group('sheet' + nx + '_' + nz + glow); this.G.add(this.mesh);
  }
  /** f(x, z) = 높이 값 u(−1..1 안팎), H = 높이 배율, 자리 x0..x1, z0..z1, y0 = 기준 높이. */
  set(x0, x1, z0, z1, y0, H, f, o = {}) {
    use(this.G); const {nx, nz, pos, nor, col, h} = this, dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    if (this.glow) { for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const e = (j * (nx + 1) + i) * 3, x = x0 + i * dx, z = z0 + j * dz, u = f(x, z); pos[e] = x; pos[e + 1] = y0; pos[e + 2] = z; nor[e + 1] = 1; col[e] = H[0] * u; col[e + 1] = H[1] * u; col[e + 2] = H[2] * u; } return; }
    const lo = o.lo ?? SHEET_LO, mid = o.mid ?? SHEET_MID, hi = o.hi ?? SHEET_HI, gain = o.gain ?? 1.5;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) h[j * (nx + 1) + i] = f(x0 + i * dx, z0 + j * dz);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, e = k * 3, u = h[k], v = clamp(u * gain, -1, 1);
      pos[e] = x0 + i * dx; pos[e + 1] = y0 + u * H; pos[e + 2] = z0 + j * dz;
      const gx = (h[j * (nx + 1) + Math.min(nx, i + 1)] - h[j * (nx + 1) + Math.max(0, i - 1)]) * H / (2 * dx), gz = (h[Math.min(nz, j + 1) * (nx + 1) + i] - h[Math.max(0, j - 1) * (nx + 1) + i]) * H / (2 * dz), l = Math.hypot(gx, 1, gz);
      nor[e] = -gx / l; nor[e + 1] = 1 / l; nor[e + 2] = -gz / l;
      const A = v < 0 ? lo : hi, q = Math.abs(v); col[e] = lerp(mid[0], A[0], q); col[e + 1] = lerp(mid[1], A[1], q); col[e + 2] = lerp(mid[2], A[2], q);
    }
    const a = o.a ?? 1; this.mesh.material.opacity = a; this.mesh.material.transparent = a < 0.999;
  }
}
const lin = h => hex3(h).map(s2l);
const SHEET_LO = lin('#07182F'), SHEET_MID = lin('#142A42'), SHEET_HI = lin('#A8D5FC');
export const sheet = new Sheet(200, 170), strip = new Sheet(600, 6);
/** 수평면에 비친 빛(빛): set(x0, x1, z0, z1, y, [r, g, b] 선형 색, (x, z) → 세기) */
export const lightSheet = new Sheet(220, 120, true);

// ---- 이 편의 무대: 틈 판 · 유리판 ------------------------------------------------------------------------------------
export const ZS = 2.9, ZG = ZS - M.L, GY0 = -0.25, GH = 4.7, GW = M.HALF * 2 + 0.3;
/** 유리판(뒤): 어두운 유리 + 금속 테. a = 진하기 */
export function glass(a = 1, o = {}) {
  const y0 = o.y0 ?? GY0, h = o.h ?? GH, z = ZG - 0.06;
  slab(vec(0, y0 + h / 2, z), GW, h, 0.08, o.color ?? '#23252C', a, {rough: 0.45, bias: 3});
  const f = '#6E7178', t = 0.09; slab(vec(0, y0 + h + t / 2, z), GW + 2 * t, t, 0.2, f, a, {rough: 0.5}); slab(vec(0, y0 - t / 2, z), GW + 2 * t, t, 0.2, f, a, {rough: 0.5});
  for (const s of [-1, 1]) slab(vec(s * (GW / 2 + t / 2), y0 + h / 2, z), t, h, 0.2, f, a, {rough: 0.5});
}
/** 점 i 의 유리판 위 자리 */
export const dotY = (i, y0 = GY0, h = GH) => y0 + 0.22 + (h - 0.44) * M.DY[i];
export const dotV = (i, k = 0, y0, h) => vec(M.DX[k][i], dotY(i, y0, h), ZG);
/** 틈 둘 난 판. 낮은 단면으로 그려 뒤의 물결이 보인다. */
export function slitPlate(a = 1, o = {}) {
  const y0 = o.y0 ?? -1.15, y1 = o.y1 ?? 0.42, h = y1 - y0, hw = o.hw ?? 4.45, d = 0.16, col = o.color ?? '#8D9098', z = o.z ?? ZS;
  const e = [[-hw, -(M.D + M.A) / 2], [-(M.D - M.A) / 2, (M.D - M.A) / 2], [(M.D + M.A) / 2, hw]];
  for (const [p, q] of e) slab(vec((p + q) / 2, y0 + h / 2, z), q - p, h, d, col, a, {rough: 0.6});
  for (const s of [-1, 1]) slab(vec(s * M.D / 2, y0 + 0.1, z), M.A, 0.2, d, col, a, {rough: 0.6});
}
/** 물결 면을 놓는다. f(x, d) = 높이(d = 판에서 유리판 쪽 거리) */
export function waves(f, H = 0.24, o = {}) { const zf = o.front ?? ZS + 1.5; sheet.set(-M.HALF, M.HALF, ZG + 0.03, zf, 0, H, (x, z) => f(x, ZS - z), o); }

// ---- 분자(공·막대) — 한 메시로 묶고 자리·크기·회전만 바꾼다 ------------------------------------------------------------------
const EL = {C: ['#4A4D55', 0.36], N: ['#4F7FB5', 0.38], H: ['#D9D5CC', 0.25], Na: ['#B9B6AE', 1]};
/** atoms → 하나의 BufferGeometry(정점 색). seg = 공의 분할, col = 원소 색 덮어쓰기 */
function molGeometry(atoms, bonds, {seg = 18, r = 1, bw = 0.13, bcol = '#7B7E86', els = EL} = {}) {
  const P = [], N = [], C = [], I = [], put = (g, m, c) => { const b = P.length / 3, gp = g.attributes.position, gn = g.attributes.normal, v = vec(0, 0, 0), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < gp.count; i++) { v.fromBufferAttribute(gp, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(...c); } for (const k of g.index.array) I.push(b + k); };
  const sg = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), cg = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const [e, x, y, z] of atoms) { const s = els[e][1] * r; m4.compose(vec(x, y, z), q.identity(), vec(s, s, s)); put(sg, m4, lin(els[e][0])); }
  for (const [i, j] of bonds) { const a = vec(...atoms[i].slice(1)), b = vec(...atoms[j].slice(1)), d = b.clone().sub(a), l = d.length(); q.setFromUnitVectors(Yax, d.normalize()); m4.compose(a.add(b).multiplyScalar(0.5), q, vec(bw, l, bw)); put(cg, m4, lin(bcol)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
function molPool(n, g, o = {}) { return pool(n, () => new THREE.Mesh(g, mat('#ffffff', {roughness: o.rough ?? 0.5, vertexColors: true}))); }
const PCB = M.bonds(M.PC_ATOMS), C7B = M.bonds(M.C70_ATOMS, 1.75);
const PC_HI = molPool(2, molGeometry(M.PC_ATOMS, PCB, {seg: 36})), PC_LO = molPool(12, molGeometry(M.PC_ATOMS, PCB, {seg: 8, r: 1.25, bw: 0.2}));
const C7_HI = molPool(2, molGeometry(M.C70_ATOMS, C7B, {seg: 24, bw: 0.15})), C7_LO = molPool(8, molGeometry(M.C70_ATOMS, C7B, {seg: 8, r: 1.2, bw: 0.22}));
/** 나트륨 뭉치: 껍질만 남긴 촘촘한 공 무리(안쪽은 보이지 않아 뺐다). 전체 원자 수 NA_N */
export const NA_N = 7000;
const NA = (() => { // fcc 격자를 공 모양으로 자름
  const a = 1, pts = []; const R = Math.cbrt(NA_N * 3 / (4 * Math.PI) / 4) * a, K = Math.ceil(R) + 1;
  for (let i = -K; i <= K; i++) for (let j = -K; j <= K; j++) for (let k = -K; k <= K; k++) for (const [u, v, w] of [[0, 0, 0], [.5, .5, 0], [.5, 0, .5], [0, .5, .5]]) { const x = i + u + 0.13, y = j + v + 0.21, z = k + w + 0.07, r = Math.hypot(x, y, z); if (r < R && r > R - 0.95) pts.push(['Na', x / R, y / R, z / R]); }
  return {pts, R};
})();
const NA_P = molPool(2, molGeometry(NA.pts, [], {seg: 10, els: {Na: ['#B4B7BF', 0.40 / NA.R]}}), {rough: 0.5});
const MOLS = {pc: PC_HI, pcLo: PC_LO, c70: C7_HI, c70Lo: C7_LO, na: NA_P};
/** 분자: kind, 세계 점 p, 배율 s(세계 단위/옹스트롬, na 는 반지름), 회전 [rx, ry, rz] 라디안, 진하기 a, heat 0..1(달궈진 빛깔) */
export function molecule(kind, p, s, rot = [0, 0, 0], a = 1, heat = 0) {
  if (a <= 0.01) return; const m = MOLS[kind].next(); if (!m) return;
  m.visible = true; m.position.copy(p); m.scale.setScalar(s); m.rotation.set(...rot, kind.startsWith('c70') ? 'ZYX' : 'XYZ'); m.material.opacity = a; m.material.transparent = a < 0.999;
  m.material.emissive.setRGB(0.55 * heat, 0.13 * heat, 0.02 * heat); return m;
}

// ---- 유리 관(진공 관) · 야구공 ---------------------------------------------------------------------------------------
const TUBE = pool(3, () => new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true), mat('#9FB3C4', {roughness: 0.25, opacity: 0.16, side: THREE.DoubleSide})));
/** 진공 관: x 방향으로 누운 투명한 관, 중심 p, 길이 l, 반지름 r */
export function tube(p, l, r, a = 1) { const m = TUBE.next(); if (!m || a <= 0.01) return; m.visible = true; m.position.copy(p); m.rotation.set(0, 0, Math.PI / 2); m.scale.set(r, l, r); m.material.opacity = 0.16 * a; }
const SEAM = Array.from({length: 181}, (_, i) => { const t = 2 * Math.PI * i / 180, a = 0.74, b = 0.26; return vec(a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), 2 * Math.sqrt(a * b) * Math.sin(2 * t)); });   // 야구공 실밥 곡선(공 표면 위의 닫힌 곡선)
/** 야구공: 중심 p, 반지름 r, 회전. 실밥은 붉은 막대 */
export function baseball(p, r, rot, a = 1) {
  ball(p, r, '#E7E1D6', a, {rough: 0.75, hi: true}); const e = new THREE.Euler(...rot), n = SEAM.length;
  const P = SEAM.map(v => v.clone().applyEuler(e));
  for (let i = 1; i < n; i++) rod(P[i - 1].clone().multiplyScalar(r * 1.004).add(p), P[i].clone().multiplyScalar(r * 1.004).add(p), 5, '#B5483A', a, 'mat');
  for (let i = 0; i < n - 1; i += 4) { const v = P[i], d = P[i + 1].clone().sub(v).normalize(), s = d.clone().cross(v).normalize(); for (const q of [-1, 1]) rod(v.clone().multiplyScalar(r * 1.008).add(p), v.clone().addScaledVector(s, 0.075 * q).addScaledVector(d, 0.045).normalize().multiplyScalar(r * 1.01).add(p), 5, '#B5483A', a, 'mat'); }
}

// ---- 띠(빛 무늬·확률 곡선): 유리판 면 위의 세로 띠, 정점 색·높이로 ---------------------------------------------------------------
class Bands {
  constructor(n, material) { this.n = n; const g = new THREE.BufferGeometry(), v = (n + 1) * 2; this.pos = new Float32Array(v * 3); this.col = new Float32Array(v * 3); const nor = new Float32Array(v * 3); for (let i = 2; i < v * 3; i += 3) nor[i] = 1; const idx = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 5); material.vertexColors = true; this.mesh = new THREE.Mesh(g, material); this.G = group('bands' + (Bands.c = (Bands.c || 0) + 1)); this.G.add(this.mesh); }
  /** f(x) → [아래 y, 위 y, 색(선형)] */
  set(z, f, a = 1) { use(this.G); for (let i = 0; i <= this.n; i++) { const x = -M.HALF + 2 * M.HALF * i / this.n, [y0, y1, c, c1 = c] = f(x), e = i * 6; this.pos.set([x, y0, z, x, y1, z], e); this.col.set([...c, ...c1], e); } this.mesh.material.opacity = a; }
}
/** 막에 맺힌 빛의 밝기(빛) */
export const lightBands = new Bands(360, glowMat('#ffffff', 1));
/** 확률 곡선의 면(무광) */
export const curveFill = new Bands(360, flatMat('#ffffff', {opacity: 0.6}));
