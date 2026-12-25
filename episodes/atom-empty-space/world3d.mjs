// 121 원자의 빈 공간 — 3D 무대. 93 원자 모형 world3d.mjs 를 옮겨 왔다(2026-12-14 사용자: "헉시 우리은하편 같은 애들도 threejs로 만들었어? threejs여야해").
// 손(hand.mjs)·책상·전자 구름의 점·핵·전자(스핀 화살표)·에너지 계단·저울·야구장과 콩·지구와 백색왜성·화살표는 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 100 우리은하 world3d.mjs 와 같은 자를 쓴다:
// V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에 붙인 채 카메라를 돌린다.
// 구름의 점은 카메라를 보는 작은 네모 수천 개를 한 메시로 묶어 그린다(우리은하의 별 무리와 같은 방식).
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘): 배타 원리가 막는 순간의 칸 테두리(신호), 높은 칸으로 올라간 에너지, 백색왜성의 빛, 중성미자(신호).
// 나머지(손·책상·구름의 점·핵·전자·계단·화살표·야구장)는 무광.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {ensureGain} from '../../pipeline/render/index.mjs';
import {handGeometry} from './hand.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 400);
const RIGHT = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);

/** 카메라: pivot(화면 px)을 화면의 그 자리에 둔 채 yaw(좌우)·pitch(위에서 내려다봄) 만큼 돌린다. zoom > 1 이면 다가간다.
 *  at = pivot 자리에 올 세계 점(기본 V(pivot)). tele > 1 이면 멀리서 좁게 본다(크기는 같고 원근과 깊이 흐림이 줄어 또렷하고 빠르다). */
export function aim(yaw = 0, pitch = 0, pivot = [540, 960], zoom = 1, at = null, tele = 1) {
  cam.fov = 2 * Math.atan(Math.tan(FOV / 2 * D2R) / tele) / D2R;
  const pv = at ?? V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST * tele / zoom); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const dx = (pivot[0] - 540) * U / zoom, dy = (960 - pivot[1]) * U / zoom;
  cam.position.addScaledVector(right, -dx).addScaledVector(up, -dy); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
}

const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export const RECT = [0, 412, 1080, 848];
/** feather [위, 아래] px: 띠의 끝에서 3D 층을 바탕으로 서서히 녹인다(곧은 선으로 잘려 보이지 않게, 빛 지도도 같이). */
export function draw(stage, o = {}) {
  for (const c of clouds) c.end();
  if ((o.alpha ?? 1) <= 0.004) return null;
  const rect = (o.rect ?? RECT).map(Math.round), [rx, ry, rw, rh] = rect, ctx = stage.ctx, [ft, fb] = o.feather ?? [50, 50], g = ensureGain(stage), gs = g.scale;
  const strips = [[ry, ft, 1], [ry + rh - fb, fb, -1]].filter(S => S[1] > 1).map(([y, h, dir]) => ({y, h, dir, img: ctx.getImageData(rx, y, rw, h),
    gy: Math.floor(y * gs), gimg: g.ctx.getImageData(Math.floor(rx * gs), Math.floor(y * gs), Math.ceil(rw * gs), Math.ceil(h * gs))}));
  const r = drawThree(stage, scene, cam, {...o, rect});
  const blend = (a, b, w, h, dir) => { for (let y = 0; y < h; y++) { const q = dir > 0 ? y / h : 1 - y / h, k = q * q * (3 - 2 * q); for (let i = y * w * 4, e = i + w * 4; i < e; i++) b[i] = a[i] + (b[i] - a[i]) * k; } };
  for (const S of strips) {
    const now = ctx.getImageData(rx, S.y, rw, S.h); blend(S.img.data, now.data, rw, S.h, S.dir); ctx.putImageData(now, rx, S.y);
    const gx = Math.floor(rx * gs), gn = g.ctx.getImageData(gx, S.gy, S.gimg.width, S.gimg.height); blend(S.gimg.data, gn.data, S.gimg.width, S.gimg.height, S.dir); g.ctx.putImageData(gn, gx, S.gy);
  }
  return r;
}
const PC = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 0.1, 400);
/** 3D 점 → 화면 px [x, y]. aim() 뒤에 쓴다. */
export function project(v) {
  if (PC.fov !== cam.fov) { PC.fov = cam.fov; PC.updateProjectionMatrix(); }
  PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true);
  const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
export const projPx = (x, y, z = 0) => project(V(x, y, z));

// ---- 색: 톤 매핑(ACES)을 거꾸로 풀어 평평한 색이 화면에 의도한 sRGB 그대로 나오게(우리은하 world3d 와 같다) ---------------
// 옅은 점이 섞이는 바탕색: film 바탕의 가운데(#2B2A30)와 가장자리 사이 — 어두운 #141416 으로 섞으면 나타나는 구름이 바탕보다 검은 덩어리로 보였다
const BG = [0x26 / 255, 0x25 / 255, 0x2B / 255];
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
// 고급 경로의 톤 매핑은 AgX(soft3d.mjs agx)이므로 그 식을 거꾸로 푼다(고정점 반복, 색마다 한 번). 아주 밝은 색은 0.88 에서 막아 번짐을 피한다.
const agxC = x => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
function agxLin(r, g, b) {
  r *= 1.25; g *= 1.25; b *= 1.25;
  const lg = v => (Math.min(4.026069, Math.max(-12.47393, Math.log2(Math.max(v, 1e-10)))) + 12.47393) / 16.5;
  let c = [0.842479 * r + 0.0784336 * g + 0.0792237 * b, 0.0423283 * r + 0.8784686 * g + 0.0791661 * b, 0.0423757 * r + 0.0784336 * g + 0.879143 * b].map(v => Math.pow(Math.max(agxC(lg(v)), 0), 1.15));
  const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; c = c.map(v => L + (v - L) * 1.6);
  return [1.196879 * c[0] - 0.0980209 * c[1] - 0.0990297 * c[2], -0.0528969 * c[0] + 1.1519031 * c[1] - 0.0989612 * c[2], -0.0529716 * c[0] - 0.0980435 * c[1] + 1.1510737 * c[2]].map(v => Math.pow(Math.max(v, 0), 2.2));
}
function invAgx(srgb) {
  const T = srgb.map(v => Math.max(0.0006, s2l(Math.min(0.88, v)))); let x = T.map(v => v * 0.8);
  for (let k = 0; k < 60; k++) { const y = agxLin(...x); x = x.map((v, i) => Math.min(12, Math.max(1e-5, v * Math.pow(T[i] / Math.max(y[i], 1e-5), 0.55)))); }
  return x;
}
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const CC = new Map();
/** 화면에 그대로 보일 색(바탕 숯색과 a 만큼 섞음) → [r, g, b] 선형. */
export function ink(h, a = 1) {
  const key = h + '|' + Math.round(clamp(a) * 200);
  let v = CC.get(key);
  if (!v) { const c = hex3(h), q = Math.round(clamp(a) * 200) / 200; v = invAgx(c.map((x, i) => x * q + BG[i] * (1 - q))); CC.set(key, v); }
  return v;
}
/** 빛(더해지는 색) — glows 구름용 선형 색. */
export const glowInk = (h, k = 1) => hex3(h).map(s => s2l(s) * k);
const flatInk = (h, a = 1, o = {}) => { const m = flatMat('#ffffff', o); m.color.setRGB(...ink(h, a)); return m; };

// ---- 점 무리: 카메라를 보는 작은 네모 n 개를 한 메시로 ---------------------------------------------------------
const clouds = [];
// 점 하나 = 카메라를 보는 작은 육각형(위 꼭짓점은 밝게, 아래는 어둡게 — 작은 알갱이처럼 보이게)
const HEX = Array.from({length: 6}, (_, j) => { const a = (j + 0.5) * Math.PI / 3; return [Math.cos(a) * 1.1, Math.sin(a) * 1.1, 1 + 0.32 * Math.sin(a)]; });
class Cloud {
  constructor(n, material, parent, lift = 0) {
    this.n = n; this.lift = lift; this.k = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 18); this.col = new Float32Array(n * 18);
    const nor = new Float32Array(n * 18); for (let i = 0; i < n * 6; i++) nor[i * 3 + 2] = 1;
    const idx = new Uint32Array(n * 12);
    for (let i = 0; i < n; i++) { const b = i * 6; idx.set([b, b + 1, b + 2, b, b + 2, b + 3, b, b + 3, b + 4, b, b + 4, b + 5], i * 12); }
    this.idx = idx; this.attr = new THREE.BufferAttribute(idx, 1);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.boundingSphere = new THREE.Sphere(V(540, 840, 0), 5);   // 그림자 지도의 범위를 정하는 데만 쓴다
    material.vertexColors = true; this.g = g;
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; parent.add(this.mesh);
    clouds.push(this);
  }
  begin() { this.k = 0; }
  /** 점 하나: 세계 좌표(x, y, z), 반지름 r(px), 색 c([r, g, b] 선형). */
  add(x, y, z, r, c) {
    if (this.k >= this.n) return;
    const o = this.k++ * 18, p = this.pos, q = this.col, s = r * U;
    if (this.lift) { const d = this.lift; x += (cam.position.x - x) * d; y += (cam.position.y - y) * d; z += (cam.position.z - z) * d; }
    for (let j = 0; j < 6; j++) {
      const [hx, hy, l] = HEX[j], a = hx * s, b = hy * s, i = o + j * 3;
      p[i] = x + RIGHT.x * a + UP.x * b; p[i + 1] = y + RIGHT.y * a + UP.y * b; p[i + 2] = z + RIGHT.z * a + UP.z * b;
      q[i] = c[0] * l; q[i + 1] = c[1] * l; q[i + 2] = c[2] * l;
    }
  }
  /** 쓴 점까지만 그린다(남은 삼각형은 색인에서 뺀다). */
  end() { this.g.setIndex(new THREE.BufferAttribute(this.idx.subarray(0, this.k * 12), 1)); this.mesh.visible = this.k > 0; }
}
const DOTG = group('dots'), GLOWG = group('glow');
/** 무광 점(구름의 점, 쌓인 측정 자리) */
// transparent 로 두어 그림자 지도·AO·깊이 흐림 계산에서 뺀다(점이 10만 개라 그 계산이 한 프레임의 대부분이었다). 구름의 점은 뒤 → 앞 차례로 들어 있다(model.mjs)
export const dots = new Cloud(130000, (() => { const m = flatMat('#ffffff'); m.transparent = true; m.depthWrite = false; return m; })(), DOTG);
/** 빛(더해지는 빛, HDR) — 잰 순간 발견된 자리의 번쩍임. 같은 자리에서 카메라 쪽으로 조금 띄운다. */
export const glows = new Cloud(400, glowMat('#ffffff', 1), GLOWG, 0.002);
/** 프레임 시작: 점 비우기 + 공·고리·막대·판·안개 비우기. aim() 뒤에 부른다. */
export function reset() {
  for (const c of clouds) c.begin();
  for (const pool of POOLS) pool.reset();
}

// ---- 원자 좌표: 화면 중심 (cx, cy) px, 배율 A px/a0, 점 (x, y, z) a0 → 세계 ---------------------------------------
export const atomV = (cx, cy, A, x, y, z) => V(cx + x * A, cy - y * A, z * A);
/** 구름의 점 n 개를 dots 에 올린다: C = 구름({P, …} 단위 a), 중심 cx·cy(px), 배율 A(px/a), 색 col, 진하기 a, 반지름 r px.
 *  warm(x, y, z) → 0..1 이 있으면 그만큼 난색(에너지)으로 물든다. band = [y0, y1, d] 화면 위·아래에서 옅게. zc = 중심의 깊이(px). */
export function cloudDots(C, n, cx, cy, A, col, a = 1, r = 2.6, {warm = null, warmCol = '#FF8A3A', band = null, grow = null, zc = 0, open = 0.55, half = false, rmax = 5.4} = {}) {
  if (a <= 0.02) return;
  const steps = 10, W2 = 6, cache = [];
  const cw = hex3(col), ch = hex3(warmCol);
  for (let w = 0; w <= W2; w++) { const q = w / W2, h = '#' + cw.map((v, i) => Math.round((v * (1 - q) + ch[i] * q) * 255).toString(16).padStart(2, '0')).join(''); for (let k = 0; k <= steps; k++) cache.push(ink(h, a * k / steps)); }
  const c0 = V(cx, cy, zc), k = A * U; C = C.take(n); const P = C.P;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (open && z > 0 && x * x + y * y < open * open) continue;   // 핵 앞은 비워 핵이 보이게
    const R0 = C.R[i] || 1e-3; if (R0 > rmax) continue;
    let q = (0.66 + 0.34 * clamp(z / 3 + 0.5)) * (0.78 + 0.3 * clamp(0.5 + 0.5 * (-0.45 * x + 0.8 * y + 0.4 * z) / R0));   // 뒤쪽은 옅게, 빛은 왼쪽 위에서(구름의 덩어리감)
    if (grow != null) q *= clamp((grow - C.R[i]) * 2.2);      // 핵 둘레부터 차오른다
    if (band) { const yy = cy - y * A; q *= clamp((yy - band[0]) / band[2]) * clamp((band[1] - yy) / band[2]); }
    if (half && y < 0) continue;
    if (q < 0.06) continue;
    const w = warm ? Math.round(clamp(warm(x, y, z)) * W2) : 0;
    dots.add(c0.x + x * k, c0.y + y * k, c0.z + z * k, r * (0.8 + 0.4 * C.Q[i]), cache[w * (steps + 1) + Math.round(clamp(q) * steps)]);
  }
}

// ---- 공 -----------------------------------------------------------------------------------------------------
const POOLS = [];
function pool(name, n, make, hide = m => { m.visible = false; }) {
  const G = group(name), items = Array.from({length: n}, () => { const m = make(); m.visible = false; G.add(m); return m; });
  const P = {G, items, k: 0, next() { return P.k < items.length ? items[P.k++] : null; }, reset() { P.k = 0; items.forEach(hide); }};
  POOLS.push(P); return P;
}
const sphere = new THREE.SphereGeometry(1, 48, 32);
const BALLS = pool('balls', 90, () => new THREE.Mesh(sphere, mat('#ffffff', {roughness: 0.6})));
/** 공: 세계 점 p, 반지름 r(px), 색, 진하기(1 미만이면 반투명). */
export function ball(p, r, color, a = 1, o = {}) {
  if (a <= 0.01) return null; const m = BALLS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(r * U, r * U * (o.sy ?? 1), r * U);
  m.material.color.set(color); m.material.roughness = o.rough ?? 0.6; m.material.opacity = a; m.material.transparent = a < 0.999;
  m.material.depthWrite = a >= 0.999;
  return m;
}
/** 핵: 양성자(난색)·중성자(회색) 공 n 개를 덩어리로. 수소면 n = 1. 세계 점 p, 덩어리 반지름 R(px). */
const NUC = (() => { const o = []; const ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 14 * 2, r = Math.sqrt(1 - y * y), th = ga * i; o.push([Math.cos(th) * r, y, Math.sin(th) * r]); } return o; })();
export function nucleus(p, R, n = 12, a = 1, PALc = {p: '#C8673A', n: '#8E8A84'}) {
  if (n <= 1) { ball(p, R, PALc.p, a, {rough: 0.55}); return; }
  ball(p, R * 0.55, PALc.n, a);
  for (let i = 0; i < n; i++) { const [x, y, z] = NUC[i % NUC.length]; ball(new THREE.Vector3(p.x + x * R * 0.55 * U, p.y + y * R * 0.55 * U, p.z + z * R * 0.55 * U), R * 0.5, i % 2 ? PALc.n : PALc.p, a, {rough: 0.55}); }
}

// ---- 고리(궤도, 퍼지는 빛) ---------------------------------------------------------------------------------------
const TCACHE = new Map();
function torusFor(R, w) { const key = Math.round(R) + ':' + Math.round(w * 2); let g = TCACHE.get(key); if (!g) { g = new THREE.TorusGeometry(Math.round(R) * U, Math.max(0.5, Math.round(w * 2) / 4) * U, 6, 160); TCACHE.set(key, g); if (TCACHE.size > 600) TCACHE.delete(TCACHE.keys().next().value); } return g; }
const RINGS = pool('rings', 16, () => new THREE.Mesh(torusFor(100, 4), flatMat('#ffffff', {opacity: 0.8})));
const GRINGS = pool('grings', 16, () => new THREE.Mesh(torusFor(100, 4), glowMat('#ffffff', 1)));
const EUL = new THREE.Euler();
/** 궤도 고리(무광): 중심 p, 반지름 R(px), 굵기 w(px), 색, 진하기, rot = [rx, ry, rz](도) — 고리는 처음에 화면 면(xy)에 있다. */
export function ring(p, R, w, color, a = 1, rot = [0, 0, 0], lit = false) {
  if (a <= 0.01 || R < 1) return null; const m = (lit ? GRINGS : RINGS).next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.geometry = torusFor(R, w);
  m.rotation.copy(EUL.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, 'ZXY'));
  if (lit) { m.material.color.setRGB(...glowInk(color, clamp(a) * 1.4)); }
  else { m.material.color.setRGB(...ink(color, 1)); m.material.opacity = clamp(a); m.material.transparent = true; }
  return m;
}
/** 고리 위의 한 점(세계): 같은 rot 로 돌린 원의 각 ang(라디안) 자리. */
export function ringPoint(p, R, rot, ang) {
  const v = new THREE.Vector3(Math.cos(ang) * R * U, Math.sin(ang) * R * U, 0).applyEuler(EUL.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, 'ZXY'));
  return v.add(p);
}

// ---- 막대(곡선·축·자취) ---------------------------------------------------------------------------------------
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false), Yax = new THREE.Vector3(0, 1, 0);
const RODS = pool('rods', 900, () => new THREE.Mesh(unitCyl, flatMat('#ffffff')));
const ROD_M = new Map();
function rodMat(color, a) { const key = color + '|' + Math.round(clamp(a) * 40); let m = ROD_M.get(key); if (!m) { m = flatInk(color, 1, {opacity: Math.round(clamp(a) * 40) / 40}); m.transparent = a < 0.999; ROD_M.set(key, m); } return m; }
const GROD_M = new Map();
function grodMat(color, k) { const key = color + '|' + Math.round(k * 20); let m = GROD_M.get(key); if (!m) { m = glowMat('#ffffff', 1); m.color.setRGB(...glowInk(color, Math.round(k * 20) / 20)); GROD_M.set(key, m); } return m; }
/** 막대 a → b(세계 점), 굵기 w(px), 색, 진하기. lit = 빛(glow). */
export function rod(a, b, w, color, al = 1, lit = false) {
  if (al <= 0.01) return; const m = RODS.next(); if (!m) return;
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); if (len < 1e-5) return;
  m.visible = true; m.material = lit ? grodMat(color, clamp(al) * 1.4) : rodMat(color, al);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yax, d.normalize()); m.scale.set(w * U, len, w * U);
}
/** 꺾은선(세계 점 배열). */
export function polyline(pts, w, color, a = 1, lit = false) { for (let i = 1; i < pts.length; i++) rod(pts[i - 1], pts[i], w, color, a, lit); }

// ---- 판(금박, 그래프 판, 돌턴의 물질 상자) -------------------------------------------------------------------------
const boxG = new THREE.BoxGeometry(1, 1, 1);
const SLABS = pool('slabs', 60, () => new THREE.Mesh(boxG, mat('#ffffff', {roughness: 0.8})));
/** 판: 중심 p, 크기 w·h·d(px), 색, 진하기, flat = 빛 없이 평평한 색, rough·metal. */
export function slab(p, w, h, d, color, a = 1, o = {}) {
  if (a <= 0.01) return null; const m = SLABS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(w * U, h * U, d * U); m.rotation.set(0, (o.ry ?? 0) * D2R, 0);
  m.material = o.flat ? flatInk(color, 1, {opacity: a}) : mat(color, {roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, opacity: a});
  if (a < 0.999) { m.material.transparent = true; m.material.depthWrite = false; }
  if (o.bias != null) m.userData.sortBias = o.bias;
  return m;
}

/** 둥근 돋보기: fn() 이 그 자리에 그린 것 가운데 원 안쪽만 남긴다(빛 지도도 같이). */
export function lens(stage, cx, cy, r, a, fn) {
  if (a <= 0.01) return;
  const x0 = Math.round(cx - r - 4), y0 = Math.round(cy - r - 4), w = 2 * Math.round(r) + 8, ctx = stage.ctx, before = ctx.getImageData(x0, y0, w, w);
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.clip(); ctx.fillStyle = '#17171B'; ctx.fillRect(x0, y0, w, w); ctx.restore();
  fn([x0, y0, w, w]);
  const now = ctx.getImageData(x0, y0, w, w), A = before.data, B = now.data;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x + x0 + 0.5 - cx, y + y0 + 0.5 - cy), k = clamp(r - d + 0.5) * a, i = (y * w + x) * 4; for (let j = 0; j < 3; j++) B[i + j] = A[i + j] + (B[i + j] - A[i + j]) * k; }
  ctx.putImageData(now, x0, y0);
}

// ---- 안개(구름의 짙기 — 확률 밀도를 옅은 공 여러 겹으로) ----------------------------------------------------------------
// 우리은하 world3d 의 가스 구름과 같은 방식: 크기를 줄여 가며 옅은 공을 겹쳐 가운데가 짙고 가장자리가 흐리다.
const HAZE_L = [[1.0, 0.035], [0.82, 0.045], [0.64, 0.055], [0.48, 0.07], [0.33, 0.085], [0.2, 0.1]];
const hazeG = new THREE.SphereGeometry(1, 40, 24);
const HAZES = pool('haze', 26, () => { const g = new THREE.Group(); HAZE_L.forEach(([k], j) => { const m = new THREE.Mesh(hazeG, flatMat('#8EC3F5', {opacity: 0.05, side: THREE.FrontSide})); m.scale.setScalar(k); m.material.depthWrite = false; m.userData.sortBias = 2 - 0.02 * j; g.add(m); }); return g; });
/** 안개: 중심 p, 반지름 r(px), 진하기 a, 색, sy = 세로 배율. */
export function haze(p, r, a = 1, color = '#8EC3F5', sy = 1) {
  if (a <= 0.01) return; const g = HAZES.next(); if (!g) return;
  g.visible = true; g.position.copy(p); g.scale.set(r * U, r * U * sy, r * U);
  g.children.forEach((m, j) => { m.material.color.setRGB(...ink(color, 1)); m.material.opacity = HAZE_L[j][1] * a; m.material.transparent = true; });
}


// ===================================================================================================================
// 121 의 물체
// ===================================================================================================================
const COOL = '#7FB8F2', WARM = '#C8673A';

// ---- 화살표(무광 3D): 대 + 원뿔 ------------------------------------------------------------------------------------
const coneG = new THREE.ConeGeometry(0.5, 1, 28), cylG = new THREE.CylinderGeometry(0.5, 0.5, 1, 28);
const CONES = pool('arrows', 60, () => new THREE.Mesh(coneG, mat('#ffffff', {roughness: 0.6})));
const SHAFTS = pool('shafts', 60, () => new THREE.Mesh(cylG, mat('#ffffff', {roughness: 0.6})));
/** 화살표 a → b(세계 점), 대 굵기 w(px). 짧으면 머리도 같이 줄어든다. */
export function arrow3(a, b, w, color, al = 1, o = {}) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); if (al <= 0.01 || len < 0.02) return;
  const hw = (o.head ?? 2.6) * w * U, hl = Math.min(hw * 1.05, len * 0.6), k = hl / (hw * 1.05), m = CONES.next(), s = SHAFTS.next(); if (!m || !s) return;
  d.normalize();
  for (const q of [m, s]) { q.visible = true; q.quaternion.setFromUnitVectors(Yax, d); q.material.color.set(color); q.material.opacity = al; q.material.transparent = al < 0.999; q.material.depthWrite = al >= 0.999; }
  m.position.copy(b).addScaledVector(d, -hl / 2); m.scale.set(hw * Math.sqrt(k), hl, hw * Math.sqrt(k));
  s.position.copy(a).addScaledVector(d, (len - hl) / 2); s.scale.set(w * U * Math.sqrt(k), Math.max(0.001, len - hl), w * U * Math.sqrt(k));
}
/** 전자: 한색 공 + 스핀 화살표(위 = 1, 아래 = −1, 사이 값이면 넘어가는 중). p = 세계 점, r = px. */
export function electron(p, r, spin = 1, al = 1, col = COOL) {
  ball(p, r, col, al, {rough: 0.5});
  if (spin === 0) return;
  const ang = (1 - spin) / 2 * Math.PI, dx = Math.sin(ang), dy = Math.cos(ang), L = r * 1.95 * U;
  const c = p.clone();
  arrow3(new THREE.Vector3(c.x - dx * L, c.y - dy * L, c.z), new THREE.Vector3(c.x + dx * L, c.y + dy * L, c.z), Math.max(3.5, r * 0.3), '#F1EDE6', al, {head: 2.5});
}

// ---- 원판(저울 접시·받침) ----------------------------------------------------------------------------------------------
const DISCS = pool('discs', 12, () => new THREE.Mesh(new THREE.CylinderGeometry(1, 0.93, 1, 72), mat('#ffffff', {roughness: 0.7})));
export function disc(p, r, h, color, al = 1) { if (al <= 0.01) return; const m = DISCS.next(); if (!m) return; m.visible = true; m.position.copy(p); m.scale.set(r * U, h * U, r * U); m.material.color.set(color); m.material.opacity = al; m.material.transparent = al < 0.999; }
const BARS = pool('bars', 60, () => new THREE.Mesh(cylG, mat('#ffffff', {roughness: 0.7})));
/** 빛을 받는 둥근 막대 a → b(굵기 w px). */
export function bar(a, b, w, color, al = 1) { if (al <= 0.01) return; const m = BARS.next(); if (!m) return; const d = new THREE.Vector3().subVectors(b, a), L = d.length(); if (L < 1e-4) return; m.visible = true; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yax, d.normalize()); m.scale.set(w * U, L, w * U); m.material.color.set(color); m.material.opacity = al; m.material.transparent = al < 0.999; }

// ---- 에너지 계단 ---------------------------------------------------------------------------------------------------
/** 계단: 왼쪽 아래 앞 모서리 (x, y) px, 칸 n, 한 칸 폭 w·높이 h·깊이 dep(px). 칸 i 의 윗면 가운데 세계 점은 stepAt. */
export function stairs(S, al = 1, colOf = null) {
  for (let i = 0; i < S.n; i++) { const H = S.h * (i + 1); slab(V(S.x + S.w * (i + 0.5), S.y - H / 2, 0), S.w - 3, H, S.dep, colOf?.(i) ?? (i % 2 ? '#747781' : '#686B75'), al, {rough: 0.85}); slab(V(S.x + S.w * (i + 0.5), S.y - H - 2, 0), S.w - 9, 5, S.dep - 8, '#A3A7B1', al, {rough: 0.8}); }
}
/** 칸 i(실수면 사이를 껑충 뛰는 길)의 j 번째 자리(−0.5 / +0.5) 위 전자 중심(아래로 향한 스핀 화살표가 칸에 묻히지 않게 조금 띄움). r = 전자 반지름 px. */
export function stepAt(S, i, j, r, hopH = 0.6) {
  const f = Math.floor(i), q = i - f, y = S.h * (f + 1 + (q > 0 ? Math.min(1, q * 1.6) : 0)) + (q > 0 ? Math.sin(Math.PI * q) * S.h * hopH : 0);
  return V(S.x + S.w * (i + 0.5 + j * 0.46), S.y - y - r * 2.05, S.dep * 0.18);
}

// ---- 손과 책상 ---------------------------------------------------------------------------------------------------------
const HAND_S = 0.4, HG = group('hand'), DESKG = group('desk');
const handMat = mat('#ffffff', {roughness: 0.72, vertexColors: true});
let handMesh = null, sleeve = null;
/** 책상 면의 높이(세계 y)와 손 자리. HAND.o = 손목(u = 0, v = 0, h = 0) 의 세계 점. */
export const HAND = {o: V(845, 1010, -300), ry: 10, S: HAND_S};   // 집게손가락 끝이 z = 0(초점 면) 가까이 오게
const HM = new THREE.Matrix4();
/** 손 cm 좌표(u, v, h) → 세계 점(lift = 책상에서 든 높이 cm). */
export function handPt(u, v, h, lift = 0) { HM.makeRotationY(HAND.ry * D2R); return new THREE.Vector3(-u * HAND_S, (h + lift) * HAND_S, v * HAND_S).applyMatrix4(HM).add(HAND.o); }
export function hand(lift = 0, al = 1, tilt = 0) {
  if (!handMesh) {
    handMesh = new THREE.Mesh(handGeometry(HAND_S), handMat); HG.add(handMesh);
    // 소매: 팔목 뒤를 덮는 천(도톰한 끝단)
    const pts = [[3.0, 0], [3.45, 0.08], [3.65, 0.45], [3.62, 1.2], [3.42, 1.55], [3.5, 3], [3.8, 14], [3.9, 24]].map(([r, y]) => new THREE.Vector2(r * HAND_S, y * HAND_S));
    sleeve = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), mat('#7A818F', {roughness: 0.95, side: THREE.DoubleSide})); HG.add(sleeve);
  }
  HG.position.copy(HAND.o); HG.position.y += lift * HAND_S; HG.rotation.set(0, HAND.ry * D2R, tilt * D2R, 'YXZ');
  sleeve.position.set(4.6 * HAND_S, 2.75 * HAND_S, 0); sleeve.rotation.set(0, 0, -Math.PI / 2 + 0.055); sleeve.scale.set(0.9, 1, 1.12);
  for (const m of [handMat, sleeve.material]) { m.opacity = al; m.transparent = al < 0.999; m.depthWrite = al >= 0.999; }
}
const deskMat = mat('#5A5048', {roughness: 0.8}), lineMat = mat('#4A413A', {roughness: 0.9}), DESK = {w: 60, d: 13, th: 0.9};
{
  const top = new THREE.Mesh(new THREE.BoxGeometry(DESK.w, DESK.th, DESK.d), deskMat); top.position.set(0, -DESK.th / 2, 0); DESKG.add(top);
  for (let i = 1; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(DESK.w, 0.02, 0.05), lineMat); l.position.set(0, 0.002, -DESK.d / 2 + i * DESK.d / 6); DESKG.add(l); }
}
/** 책상: 윗면이 손의 h = 0 과 같다. */
export function desk(al = 1, z = -4.4) { DESKG.position.set(0, HAND.o.y, z); for (const m of [deskMat, lineMat]) { m.opacity = al; m.transparent = al < 0.999; m.depthWrite = al >= 0.999; } }

// ---- 야구장(1 m = PARK.m 세계 단위, 배율 Z 로 커진다)과 콩 한 알 ------------------------------------------------------------
// 원점 = 야구장 한가운데(2루 베이스 바로 뒤 흙). 홈 플레이트는 보는 이 쪽(+z).
const PG = group('park'), PK = 9.2 / 200, PARKS = new THREE.Group(), LOCAL = new THREE.Group(); PG.add(PARKS, LOCAL);
export const PARK = {m: PK, home: 40};
{
  const add = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x * PK, y * PK, z * PK); PARKS.add(q); return q; };
  const flat = (r0, r1, a0 = 0, a1 = 2 * Math.PI, n = 96) => { const g = new THREE.RingGeometry(r0 * PK, r1 * PK, n, 1, a0, a1 - a0); g.rotateX(-Math.PI / 2); return g; };
  const G1 = mat('#4C6447', {roughness: 0.95}), G2 = mat('#425A3F', {roughness: 0.95}), DIRT = mat('#94694A', {roughness: 0.95}), WHITE = mat('#EDE8DE', {roughness: 0.8}), H = PARK.home;
  // 바탕 잔디 + 홈에서 본 둥근 깎기 무늬(홈 둘레 고리, 번갈아 두 색)
  add(flat(0, 86), G2, 0, -0.5, 0);
  for (let i = 3; i < 14; i++) if (i % 2) { const r0 = i * 9, g = flat(r0, r0 + 9, Math.PI / 4, Math.PI * 3 / 4, 48); add(g, G1, 0, -0.35, H); }
  add(flat(0, 29), DIRT, 0, -0.2, H - 20);                                      // 내야 흙
  const dia = new THREE.PlaneGeometry(22.5 * PK, 22.5 * PK); dia.rotateX(-Math.PI / 2); dia.rotateY(Math.PI / 4); add(dia, G1, 0, -0.05, H - 19.4);   // 내야 잔디
  add(flat(0, 2.9, 0, 2 * Math.PI, 32), DIRT, 0, 0.1, H - 18.4); add(flat(0, 5, 0, 2 * Math.PI, 32), DIRT, 0, 0.05, H);
  for (const s of [-1, 1]) { const L = 98, q = add(new THREE.BoxGeometry(0.7 * PK, 0.05 * PK, L * PK), WHITE, s * L / 2 * Math.SQRT1_2, 0.12, H - L / 2 * Math.SQRT1_2); q.rotation.y = -s * Math.PI / 4; }
  for (const [x, z] of [[0, H], [19.4, H - 19.4], [-19.4, H - 19.4], [0, 1.2]]) if (z !== 1.2) add(new THREE.BoxGeometry(1.5 * PK, 0.4 * PK, 1.5 * PK), WHITE, x, 0.3, z).rotation.y = Math.PI / 4;
  add(new THREE.BoxGeometry(0.38 * PK, 0.09 * PK, 0.38 * PK), mat('#F1EDE6', {roughness: 0.8}), 0.45, 0.045, 0.75).rotation.y = Math.PI / 4;   // 2루 베이스
  // 담장과 관중석 세 단
  const lathe = (pts, m) => add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * PK, y * PK)), 120), m);
  lathe([[86, -0.5], [86, 4], [86.8, 4]], mat('#3F5A52', {roughness: 0.9, side: THREE.DoubleSide}));
  const SE = ['#77808F', '#6A7381', '#5E6673'];
  [[86.8, 4, 91, 7], [91, 8, 95.5, 12], [95.5, 13.5, 100, 18.5]].forEach(([r0, y0, r1, y1], i) => { lathe([[r0, y0 - 1.5], [r0, y0], [r1, y1], [r1, 0]], mat(SE[i], {roughness: 0.95, side: THREE.DoubleSide})); });
  // 관중: 관중석 위 작은 알(씨앗 고정)
  let sd = 121; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ig = new THREE.IcosahedronGeometry(0.62 * PK, 0), cols = ['#B9BEC8', '#8FA6BE', '#D8C9B4', '#9A8F88'].map(c => mat(c, {roughness: 0.95}));
  const N = 1100, big = cols.map(() => []), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const k = i % 3, q = rr(), th = rr() * 2 * Math.PI, [r0, y0, r1, y1] = [[86.8, 4, 91, 7], [91, 8, 95.5, 12], [95.5, 13.5, 100, 18.5]][k], r = r0 + (r1 - r0) * (0.1 + 0.8 * q), y = y0 + (y1 - y0) * (0.1 + 0.8 * q) + 0.5; big[Math.floor(rr() * 4)].push([Math.cos(th) * r, y, Math.sin(th) * r]); }
  big.forEach((L, c) => { const p = [], n = [], ip = ig.attributes.position, inn = ig.attributes.normal; for (const [x, y, z] of L) for (let i = 0; i < ip.count; i++) { p.push(ip.getX(i) + x * PK, ip.getY(i) + y * PK, ip.getZ(i) + z * PK); n.push(inn.getX(i), inn.getY(i), inn.getZ(i)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); add(g, cols[c]); });
}
// 가까이 갔을 때의 땅: 같은 흙색 판(크기 고정) + 크기가 여러 단계인 흙 알갱이
const dirtBig = new THREE.Mesh((() => { const g = new THREE.CircleGeometry(40, 64); g.rotateX(-Math.PI / 2); return g; })(), mat('#94694A', {roughness: 0.95})); LOCAL.add(dirtBig);
const PEBS = []; {
  let sd = 77; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position;
  const ms = ['#A67B57', '#7E5B3F', '#B18D6B', '#735539'].map(c => mat(c, {roughness: 0.95}));
  for (let s = 0.03; s > 0.0002; s *= 0.45) for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(g, ms[i % 4]), r = s * (0.5 + 0.7 * rr()), d = s * (4 + 26 * Math.sqrt(rr())), th = rr() * 6.283; m.userData = {r, x: Math.cos(th) * d, z: Math.sin(th) * d, f: 0.55 + 0.25 * rr()}; LOCAL.add(m); PEBS.push(m); }
}
// 흙을 고른 자국(가는 골) — 다가가는 동안 크기가 읽히게 두 단계로: 60 cm 간격과 3 cm 간격
const RAKE = []; for (const [gap, w, len, n] of [[0.6, 0.05, 16, 15], [0.03, 0.0035, 0.8, 15]]) for (let i = -n; i <= n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat('#805A3F', {roughness: 0.95})); m.userData = {x: (i + 0.5) * gap, w, len, gap}; LOCAL.add(m); RAKE.push(m); }
const pea = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat('#D07A45', {roughness: 0.55})); LOCAL.add(pea);
/** 야구장: 원점의 세계 점 o, 배율 Z(1 = 지름 200 m 가 920 px), 콩 반지름 peaR(px, 0 이면 실제 비율). */
export function park(o, Z) {
  PG.position.copy(o); PARKS.visible = Z < 260; PARKS.scale.setScalar(Z);
  const near = Z > 24; dirtBig.visible = near; dirtBig.position.y = -0.2 * PK * Math.min(Z, 24) * (Z > 200 ? 0.2 : 1) + (Z > 200 ? 0 : 0.0);
  if (Z <= 260) dirtBig.position.y = -0.2 * PK * Z - 0.004;
  else dirtBig.position.y = 0;
  const k = PK * Z;
  for (const m of PEBS) { const u = m.userData, r = u.r * k; m.visible = Z > 60 && r > 0.012 && Math.hypot(u.x, u.z) * k < 16; if (m.visible) { m.scale.set(r, r * u.f, r); m.position.set(u.x * k, r * u.f * 0.35, u.z * k); } }
  for (const m of RAKE) { const u = m.userData, w = u.w * k; m.visible = Z > 24 && w > 0.008 && w < 0.7 && Math.abs(u.x) * k < 14; if (m.visible) { m.scale.set(w, 0.012, Math.min(40, u.len * k)); m.position.set(u.x * k, dirtBig.position.y + 0.002, 0); } }
  const pr = 0.00333 * k; pea.visible = pr > 0.01; pea.scale.setScalar(Math.max(pr, 1e-6)); pea.position.y = pr * 0.94;
  return pr / U;
}

// ---- 지구와 백색왜성 -------------------------------------------------------------------------------------------------------
const EG = group('earth'), earth = (() => {
  const g = new THREE.SphereGeometry(1, 160, 110), p = g.attributes.position, c = new Float32Array(p.count * 3), sea = new THREE.Color('#3E6E9C'), land = new THREE.Color('#7E8F63'), dry = new THREE.Color('#B49A72'), ice = new THREE.Color('#E6EAEC'), q = new THREE.Color();
  // 대륙: 구면 위 둥근 얼룩의 합(대강의 자리 — 아프리카·유라시아·아메리카·호주·남극)
  const LAND = [[5, 20, 24], [-15, 22, 16], [50, 30, 26], [55, 75, 30], [35, 100, 22], [62, 115, 26], [20, 78, 11], [48, 5, 12], [50, -100, 26], [62, -115, 18], [32, -100, 13], [15, -90, 7], [-8, -60, 20], [-30, -65, 12], [-25, 134, 17], [72, -40, 11], [23, 46, 11], [0, 113, 8], [-20, 47, 5]];
  const V3 = LAND.map(([la, lo, r]) => [Math.cos(la * D2R) * Math.cos(lo * D2R), Math.sin(la * D2R), -Math.cos(la * D2R) * Math.sin(lo * D2R), r * D2R]);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let f = 0; for (const [a, b, cc, r] of V3) { const an = Math.acos(clamp(a * x + b * y + cc * z, -1, 1)); f = Math.max(f, 1 - an / r); }
    f += 0.09 * Math.sin(9 * x + 4 * y) * Math.sin(8 * y - 5 * z) + 0.06 * Math.sin(19 * z + 7 * x) * Math.sin(17 * y);
    const L = clamp((f - 0.12) / 0.05), la = Math.abs(Math.asin(clamp(y, -1, 1))) / D2R; q.copy(sea).lerp(la > 12 && la < 32 ? dry : land, L).lerp(ice, clamp((la - 74 + 2.5 * Math.sin(3 * Math.atan2(z, x))) / 5)); c.set([q.r, q.g, q.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, mat('#ffffff', {roughness: 0.75, vertexColors: true})); EG.add(m); return m;
})();
export function earthAt(p, r, spin, al = 1) { earth.position.copy(p); earth.scale.setScalar(r * U); earth.rotation.set(0.12, spin, 0.18, 'ZXY'); earth.material.opacity = al; earth.material.transparent = al < 0.999; }
const GBALL = pool('gballs', 40, () => new THREE.Mesh(sphere, glowMat('#ffffff', 1, {side: THREE.FrontSide})));
/** 빛나는 공(에너지·신호): 세기 k. */
export function glowBall(p, r, color, k = 1) { if (k <= 0.01) return; const m = GBALL.next(); if (!m) return; m.visible = true; m.position.copy(p); m.scale.setScalar(r * U); m.material.color.setRGB(...glowInk(color, k)); }
