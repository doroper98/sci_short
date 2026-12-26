// 아재개그 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다'). 카메라와 색 도구는 123 시공간 world3d.mjs 에서 옮겨 왔다.
// 이 편의 물체: 지구본, 원고지와 연필, 비구름·체중계·줄자, 새우, 고래, 밥그릇, 말(체스 말 꼴의 사람), 뇌, 점수 그래프 판, 바나나 껍질, 마이크.
// 가수의 얼굴은 그리지 않는다. 과자 포장은 모형으로 만들지 않고, 사용자가 준 제품 사진 두 장을 2D 로 그대로 얹는다(photos.mjs). 글자는 2D(scenes.mjs). 빛나는 것(glowMat): 소리와 뜻의 신호, 활발해진 뇌 자리.
import {createRequire} from 'node:module'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {THREE, drawThree, mat, glowMat} from '../../pipeline/render/three3d.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas, loadImage} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');
export const vec = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.1, 200);
const RIGHT = vec(1, 0, 0), UP = vec(0, 1, 0), FWD = vec(0, 0, -1); let FOCUS = 20;
/** 카메라: target 을 화면 자리 at 에 둔 채 yaw·pitch 로 돌린다. fov 30·dist 20 이면 1 = 약 179 px */
export function view({yaw = 0, pitch = 0, target = vec(0, 0, 0), at = [540, 860], dist = 20, fov = 30} = {}) {
  cam.fov = fov; cam.clearViewOffset?.(); cam.aspect = 1080 / 1920; cam.updateProjectionMatrix(); const px = 2 * Math.tan(fov / 2 * D2R) / 1920;
  const dir = vec(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(target).addScaledVector(dir, dist); cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
  cam.position.addScaledVector(RIGHT, -(at[0] - 540) * px * dist).addScaledVector(UP, (at[1] - 960) * px * dist); cam.updateMatrixWorld(true); cam.getWorldDirection(FWD); FOCUS = dist;
}
const PC = new THREE.PerspectiveCamera();
export function project(v) { PC.fov = cam.fov; PC.aspect = 1080 / 1920; PC.near = 0.1; PC.far = 200; PC.updateProjectionMatrix(); PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true); const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920]; }
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const lin = h => hex3(h).map(s2l);
const mixc = (a, b, q) => a.map((v, i) => lerp(v, b[i], clamp(q)));

// ---- 물건 창고: make 로 한 번 만들고 프레임마다 켠다 ----
const POOLS = [];
function pool(make) { const items = []; const P = {k: 0, next() { if (P.k >= items.length) { const m = make(); scene.add(m); items.push(m); } const m = items[P.k++]; m.visible = true; m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); return m; }, reset() { for (const m of items) m.visible = false; P.k = 0; }}; POOLS.push(P); return P; }
export function reset() { for (const p of POOLS) p.reset(); }
export function draw(stage, o = {}) { const q = {rect: [0, 280, 1080, 980], dof: 0.12, focus: FOCUS - 0.3, ...o}; const F = o.feather ?? [60, 60], ctx = stage.ctx, [rx, ry, rw, rh] = q.rect;
  const S = [[ry, F[0], 1], [ry + rh - F[1], F[1], -1]].map(([y, h, d]) => ({y, h, d, img: ctx.getImageData(rx, y, rw, h)})), r = drawThree(stage, scene, cam, q);
  for (const s of S) { const now = ctx.getImageData(rx, s.y, rw, s.h), a = s.img.data, b = now.data; for (let y = 0; y < s.h; y++) { let k = (y + 0.5) / s.h; if (s.d < 0) k = 1 - k; k = smooth(k); for (let i = y * rw * 4, e = i + rw * 4; i < e; i++) b[i] = lerp(a[i], b[i], k); } ctx.putImageData(now, rx, s.y); }
  return r; }

// ---- 잡음 ----
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, sm = t => t * t * t * (t * (t * 6 - 15) + 10);
function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), L = (a, b) => lerp(lerp(hash(i, j + a, k + b), hash(i + 1, j + a, k + b), u), 0, 0); return lerp(lerp(L(0, 0), L(1, 0), v), lerp(L(0, 1), L(1, 1), v), w) * 2 - 1; }
const seeded = s => () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; let t = Math.imul(s ^ s >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; };

// ---- 기하 도구 ----
const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 48, 32), CYL = new THREE.CylinderGeometry(1, 1, 1, 48);
function mesh(g, c, o = {}) { return new THREE.Mesh(g, typeof c === 'string' ? mat(c, {roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, side: o.side}) : c); }
function put(G, m, p, s, r) { if (p) m.position.set(...p); if (s) Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); if (r) m.rotation.set(...r); G.add(m); return m; }
const Yv = vec(0, 1, 0);
function rod(G, a, b, r, c, o = {}) { const d = b.clone().sub(a), m = mesh(CYL, c, o); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, d.length(), r); m.quaternion.setFromUnitVectors(Yv, d.normalize()); G.add(m); return m; }
function rbox(w, h, d, r = 0.06, seg = 5) { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI); const b = Math.min(r * 0.6, d * 0.3); const g = new THREE.ExtrudeGeometry(s, {depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 10}); g.translate(0, 0, -(d - 2 * b) / 2); return g; }
const lathe = (P, n = 96) => { const g = new THREE.LatheGeometry(new THREE.SplineCurve(P.map(p => new THREE.Vector2(...p))).getPoints(P.length * 8), n); return g; };
/** 격자 곡면 f(u, v) → {p: [x, y, z], c: 선형 색} */
function surf(nu, nv, f, closeU = false, flip = false) { const pos = [], col = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); pos.push(...q.p); col.push(...q.c); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; flip ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (closeU) { const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } } return g; }
const vmat = (rough = 0.7, o = {}) => mat('#ffffff', {roughness: rough, vertexColors: true, side: THREE.DoubleSide, ...o});
/** 별 모양(가운데에서 한 번만 만나는) 덩어리: 타원 공들의 부드러운 합집합 → 방향마다 반지름 */
function blobR(S, k) { return d => { let acc = 0; for (const [c, r, e = [1, 1, 1]] of S) { const dx = d[0] / e[0], dy = d[1] / e[1], dz = d[2] / e[2], ox = c[0] / e[0], oy = c[1] / e[1], oz = c[2] / e[2], A = dx * dx + dy * dy + dz * dz, B = dx * ox + dy * oy + dz * oz, C = ox * ox + oy * oy + oz * oz - r * r, D = B * B - A * C; if (D > 0) { const t = (B + Math.sqrt(D)) / A; if (t > 0) acc += Math.exp(k * t); } } return Math.log(Math.max(acc, 1.0001)) / k; }; }
const sph = (u, v) => { const th = 2 * Math.PI * u, ph = Math.PI * clamp(v, 0.0005, 0.9995); return [Math.sin(ph) * Math.cos(th), Math.cos(ph), -Math.sin(ph) * Math.sin(th)]; };

// ---- 지구본 ----
const EMAP = await (async () => { const im = await loadImage(path.resolve(here, '../spacetime/earth.jpg')), c = createCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); return {w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data}; })();
const EARTH = () => { const g = new THREE.SphereGeometry(1, 460, 240), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lat = Math.asin(clamp(y, -1, 1)), lon = Math.atan2(x, z), a = ((Math.min(EMAP.h - 1, Math.floor((0.5 - lat / Math.PI) * EMAP.h))) * EMAP.w + Math.floor((lon / (2 * Math.PI) + 0.5) * EMAP.w) % EMAP.w) * 4; c.set([0, 1, 2].map(k => s2l(EMAP.d[a + k] / 255) * 0.95), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const GLOBE = pool(() => { const G = new THREE.Group(), tilt = new THREE.Group(), e = new THREE.Mesh(EARTH(), mat('#ffffff', {roughness: 0.55, vertexColors: true})), br = '#B98A4A';
  tilt.rotation.z = -23.4 * D2R; tilt.add(e); G.add(tilt); G.userData.e = e;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.045, 18, 110, Math.PI + 0.62), mat(br, {roughness: 0.4, metalness: 0.5})); arc.rotation.z = Math.PI / 2 - 23.4 * D2R; G.add(arc);
  for (const s of [1, -1]) { const d = vec(Math.sin(23.4 * D2R) * s, Math.cos(23.4 * D2R) * s, 0); rod(G, d.clone().multiplyScalar(0.98), d.clone().multiplyScalar(1.2), 0.04, br, {metal: 0.5, rough: 0.4}); put(G, mesh(SPH, br, {metal: 0.5, rough: 0.4}), d.clone().multiplyScalar(1.22).toArray(), 0.07); }
  rod(G, vec(0, -1.13, 0), vec(0, -1.5, 0), 0.06, br, {metal: 0.5, rough: 0.4});
  put(G, mesh(lathe([[0, -1.42], [0.12, -1.42], [0.2, -1.5], [0.42, -1.56], [0.66, -1.6], [0.72, -1.68], [0.7, -1.74], [0, -1.74]]), '#5B3A26', {rough: 0.5, side: THREE.DoubleSide})); return G; });
/** 지구본: 공 가운데 p, 반지름 r, 앞에 보이는 경도 */
export function globe(p, r, lon) { const g = GLOBE.next(); g.position.copy(p); g.scale.setScalar(r); g.userData.e.rotation.y = -lon * D2R; return g; }

// ---- 원고지와 연필 ----
const COLS = 10, ROWS = 12, CW = 0.2;
const SHEET = pool(() => { const G = new THREE.Group(), w = COLS * CW + 0.36, h = ROWS * 0.27 + 0.4; put(G, mesh(rbox(w, h, 0.03, 0.03, 2), '#E9E3D6', {rough: 0.92})); const ln = mat('#C77B55', {roughness: 0.9});
  for (let r = 0; r < ROWS; r++) { const y = h / 2 - 0.26 - r * 0.27; for (const e of [0.1, -0.1]) put(G, mesh(BOX, ln), [0, y + e, 0.016], [COLS * CW, 0.007, 0.004]); for (let c = 0; c <= COLS; c++) put(G, mesh(BOX, ln), [(c - COLS / 2) * CW, y, 0.016], [0.007, 0.2, 0.004]); }
  const rnd = seeded(77), ink = mat('#2A2A30', {roughness: 0.9}); G.userData.cells = []; G.userData.h = h; G.userData.w = w;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const cell = new THREE.Group(), x = (c + 0.5 - COLS / 2) * CW, y = h / 2 - 0.26 - r * 0.27; if ((r === 0 && c < 1) || rnd() < 0.17 || (r === 4 && c > 6) || (r === 9 && c > 4)) { G.userData.cells.push(cell); G.add(cell); continue; }
    // 글씨: 칸마다 획 서너 개(읽히는 글자가 아니다)
    const S = [[-0.035, 0.03, 0.06, 0], [-0.035, -0.0, 0.06, Math.PI / 2], [0.035, 0.012, 0.1, Math.PI / 2], [0.0, -0.05, 0.08, 0], [0.012, 0.03, 0.05, 0.6]]; const n = 3 + Math.floor(rnd() * 2.9), o = Math.floor(rnd() * 5); for (let k = 0; k < n; k++) { const q = S[(k + o) % 5]; put(cell, mesh(BOX, ink), [x + q[0] + (rnd() - 0.5) * 0.02, y + q[1] + (rnd() - 0.5) * 0.02, 0.018], [q[2], 0.015, 0.006], [0, 0, q[3] + (rnd() - 0.5) * 0.25]); }
    G.userData.cells.push(cell); G.add(cell); } return G; });
/** 원고지: 가운데 p, 배율 s, 회전 [x, y, z](라디안), 쓴 만큼 q. 마지막으로 쓴 칸의 자리(세계)를 돌려준다 */
export function sheet(p, s, rot, q = 1) { const g = SHEET.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.set(...rot); const n = Math.floor(q * COLS * ROWS); g.userData.cells.forEach((c, i) => { c.visible = i < n; }); g.updateMatrixWorld(true); const k = Math.min(n, COLS * ROWS - 1), r = Math.floor(k / COLS), c = k % COLS; return g.localToWorld(vec((c + 0.5 - COLS / 2) * CW, g.userData.h / 2 - 0.26 - r * 0.27, 0.03)); }
const PENCIL = pool(() => { const G = new THREE.Group(), hx = r => new THREE.CylinderGeometry(r, r, 1, 6); put(G, mesh(hx(0.075), '#D9662A', {rough: 0.45}), [0, 1.08, 0], [1, 1.62, 1]); put(G, mesh(new THREE.CylinderGeometry(0.075, 0.018, 0.22, 24), '#D8B283', {rough: 0.8}), [0, 0.16, 0]); put(G, mesh(new THREE.ConeGeometry(0.019, 0.06, 20), '#26262B', {rough: 0.5}), [0, 0.028, 0], null, [Math.PI, 0, 0]);
  put(G, mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 32), '#B9B4A8', {metal: 0.6, rough: 0.35}), [0, 1.96, 0]); for (const y of [1.92, 1.96, 2.0]) put(G, mesh(new THREE.TorusGeometry(0.081, 0.008, 8, 36), '#8E8A80', {metal: 0.5}), [0, y, 0], null, [Math.PI / 2, 0, 0]); put(G, mesh(lathe([[0, 2.18], [0.05, 2.17], [0.072, 2.13], [0.074, 2.03], [0, 2.03]], 32), '#C98274', {rough: 0.85, side: THREE.DoubleSide})); return G; });
/** 연필: 심 끝 p, 배율, 몸통 방향 */
export function pencil(p, s, dir) { const g = PENCIL.next(); g.position.copy(p); g.scale.setScalar(s); g.quaternion.setFromUnitVectors(Yv, dir.clone().normalize()); return g; }

// ---- 비구름, 체중계, 줄자 ----
const cloudR = blobR([[[0, 0, 0], 0.8, [1.45, 1, 0.95]], [[-0.95, -0.1, 0.1], 0.58], [[0.98, -0.08, 0.05], 0.62], [[-0.42, 0.5, 0.05], 0.66], [[0.38, 0.58, -0.05], 0.72], [[0.0, 0.25, 0.5], 0.55], [[-0.62, 0.05, 0.42], 0.48], [[0.64, 0.12, 0.44], 0.5], [[1.42, -0.24, 0], 0.36], [[-1.4, -0.26, 0], 0.34], [[0, -0.2, 0.1], 0.7, [1.6, 0.7, 0.9]], [[-0.8, 0.42, 0.3], 0.36], [[0.92, 0.4, 0.25], 0.36], [[-0.05, 0.95, 0.1], 0.42], [[0.3, 0.42, 0.62], 0.36], [[-0.3, 0.12, 0.74], 0.34], [[1.1, 0.02, 0.5], 0.32], [[-1.08, 0.0, 0.48], 0.32]], 20);
const CLOUD = pool(() => { const lo = lin('#8FA6BE'), hi = lin('#E4E8EC'); return new THREE.Mesh(surf(260, 150, (u, v) => { const d = sph(u, v), r = cloudR(d), n = noise(d[0] * 5, d[1] * 5, d[2] * 5) * 0.012; const p = d.map(x => x * (r + n)); if (p[1] < -0.42) p[1] = -0.42 + (p[1] + 0.42) * 0.35; return {p, c: mixc(lo, hi, smooth((p[1] + 0.5) / 1.1))}; }, true, true), vmat(0.95)); });
export function cloud(p, s) { const g = CLOUD.next(); g.position.copy(p); Array.isArray(s) ? g.scale.set(...s) : g.scale.setScalar(s); return g; }
/** 비니: 구름 꼭대기에 씌우는 민무늬 검은 털모자(상표·글자 없음). 구름과 같은 자리·배율로 놓아 늘 함께 움직인다 */
const HAT = pool(() => { const G = new THREE.Group(), c0 = [0.02, 0.68, 0.02], R = [1.2, 1.0, 1.0], dk = lin('#0B0B0E'), hi = lin('#24252B'), rib = a => 0.5 + 0.5 * Math.cos(a * 64);
  const dome = surf(512, 60, (u, v) => { const a = 2 * Math.PI * u, ph = v * Math.PI / 2, w = Math.pow(Math.sin(ph), 0.86), k = 1 + 0.016 * (rib(a) - 0.5) * smooth(v * 5), fold = 1 + 0.03 * Math.sin(a * 5) * Math.exp(-(((v - 0.22) / 0.16) ** 2)); return {p: [c0[0] + Math.cos(a) * R[0] * w * k * fold, c0[1] + Math.cos(ph) * R[1] * (1 - 0.05 * Math.exp(-((v / 0.08) ** 2))), c0[2] - Math.sin(a) * R[2] * w * k * fold], c: mixc(dk, hi, rib(a) * 0.6 * smooth(v * 5) + 0.15)}; }, true, true);
  const cuff = surf(512, 24, (u, v) => { const a = 2 * Math.PI * u, q = 2 * Math.PI * v, k = 1 + 0.014 * (rib(a) - 0.5), rr = 1.02 + 0.055 * Math.cos(q), y = c0[1] + 0.0 + 0.2 * Math.sign(Math.sin(q)) * Math.pow(Math.abs(Math.sin(q)), 0.7); return {p: [c0[0] + Math.cos(a) * R[0] * rr * k, y, c0[2] - Math.sin(a) * R[2] * rr * k], c: mixc(dk, hi, rib(a) * 0.75 + 0.2)}; }, true, false);
  for (const g of [dome, cuff]) G.add(new THREE.Mesh(g, vmat(0.95))); return G; });
export function hat(p, s) { const g = HAT.next(); g.position.copy(p); g.scale.setScalar(s); return g; }
const DROP = (() => { const P = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; P.push([0.5 * Math.sin(a) * Math.pow(Math.sin(a / 2), 1.6), Math.cos(a)]); } return new THREE.LatheGeometry(P.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), 20); })();
const DROPS = pool(() => new THREE.Mesh(DROP, mat('#5B9BD8', {roughness: 0.25, side: THREE.DoubleSide})));
export function drop(p, s) { const g = DROPS.next(); g.position.copy(p); g.scale.setScalar(s); return g; }
const SCALE = pool(() => { const G = new THREE.Group(); put(G, mesh(rbox(3.0, 1.9, 0.26, 0.24), '#3E4654', {rough: 0.5}), [0, -0.13, 0], null, [-Math.PI / 2, 0, 0]); put(G, mesh(rbox(2.76, 1.66, 0.04, 0.18), '#59657A', {rough: 0.85}), [0, 0.015, 0], null, [-Math.PI / 2, 0, 0]); for (let i = -6; i <= 6; i++) put(G, mesh(BOX, '#4A5466', {rough: 0.9}), [i * 0.19, 0.038, -0.2], [0.03, 0.014, 1.0]);
  // 앞쪽 눈금창
  const D = new THREE.Group(); D.position.set(0, 0.36, 1.12); D.rotation.x = -0.32; G.add(D); const c = new THREE.CylinderGeometry(0.62, 0.68, 0.2, 72); put(D, mesh(c, '#3E4654', {rough: 0.45}), null, null, [Math.PI / 2, 0, 0]); put(D, mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.03, 72), '#E6E1D6', {rough: 0.85}), [0, 0, 0.1], null, [Math.PI / 2, 0, 0]); put(D, mesh(new THREE.TorusGeometry(0.56, 0.035, 14, 80), '#B9B4A8', {metal: 0.6, rough: 0.35}), [0, 0, 0.11]);
  for (let i = 0; i <= 24; i++) { const a = (-130 + i * 260 / 24) * D2R, L = i % 4 ? 0.06 : 0.11; put(D, mesh(BOX, i > 18 ? '#C8501E' : '#3A3C42'), [Math.sin(a) * (0.49 - L / 2), Math.cos(a) * (0.49 - L / 2), 0.12], [i % 4 ? 0.012 : 0.022, L, 0.01], [0, 0, -a]); }
  const H = new THREE.Group(); H.position.z = 0.135; put(H, mesh(BOX, '#D9561E'), [0, 0.17, 0], [0.028, 0.44, 0.014]); put(H, mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 28), '#3A3C42'), null, null, [Math.PI / 2, 0, 0]); D.add(H); G.userData.H = H; return G; });
/** 체중계: 발판 윗면 가운데 p, 바늘 q 0~1 */
export function weigh(p, s, q) { const g = SCALE.next(); g.position.copy(p); g.scale.setScalar(s); g.userData.H.rotation.z = -(-130 + 260 * q) * D2R; return g; }
/** 줄자: 구름 허리를 감은 띠(타원, 앞 절반이 보인다). R 은 반지름 함수 */
const TAPE = pool(() => { const G = new THREE.Group(), y0 = 0.02, W = 0.15, band = surf(200, 4, (u, v) => { const a = 2 * Math.PI * u, d = [Math.cos(a), 0.0, Math.sin(a)], r = cloudR(d) + 0.035; return {p: [d[0] * r, y0 + (v - 0.5) * W * 2, d[2] * r], c: lin('#D9A33A')}; }, true); G.add(new THREE.Mesh(band, vmat(0.6)));
  for (let i = 0; i < 132; i++) { const a = 2 * Math.PI * i / 132, d = [Math.cos(a), 0, Math.sin(a)], r = cloudR(d) + 0.042, a2 = a + 0.02, r2 = cloudR([Math.cos(a2), 0, Math.sin(a2)]) + 0.042, ry = Math.atan2(-(Math.sin(a2) * r2 - d[2] * r), Math.cos(a2) * r2 - d[0] * r), L = i % 5 ? 0.09 : 0.17; put(G, mesh(BOX, i % 5 ? '#3A342A' : '#2A241C'), [d[0] * r, y0 + W - L / 2, d[2] * r], [0.014, L, 0.012], [0, ry, 0]); } return G; });
export function tape(p, s) { const g = TAPE.next(); g.position.copy(p); g.scale.setScalar(s); return g; }

// ---- 새우 ----
function tubeAlong(curve, n, m, rad, color, squash = 1) { const F = curve.computeFrenetFrames(n, false); return surf(m, n, (u, v) => { const i = Math.round(v * n), c = curve.getPointAt(i / n), a = 2 * Math.PI * u, r = rad(i / n, a), N = F.normals[i], B = F.binormals[i], x = Math.cos(a) * r, y = Math.sin(a) * r * squash; return {p: [c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y], c: color(i / n, a)}; }, true); }
const thin = (P, r0, r1, c, seg = 40) => { const cv = new THREE.CatmullRomCurve3(P.map(p => vec(...p))); return tubeAlong(cv, seg, 10, v => lerp(r0, r1, v), () => c); };
const SHRIMP = pool(() => { const G = new THREE.Group(), A = lin('#E8763A'), B = lin('#F6C9A6'), C = lin('#B8431C');
  // 몸: 머리가슴(왼쪽 위)에서 등이 굽어 꼬리까지. 마디마다 껍데기 끝이 살짝 들린다
  const back = new THREE.CatmullRomCurve3([[-1.5, 0.52, 0], [-1.0, 0.72, 0], [-0.35, 0.86, 0], [0.4, 0.78, 0], [1.02, 0.36, 0], [1.28, -0.3, 0], [1.05, -0.92, 0], [0.55, -1.22, 0]].map(p => vec(...p)));
  const seg = v => v < 0.36 ? 0 : (v - 0.36) / 0.64 * 6, rad = v => { let r = v < 0.05 ? 0.46 * Math.sqrt(1 - (1 - v / 0.05) ** 2 * 0.98) * 0.62 : v < 0.36 ? lerp(0.285, 0.5, smooth((v - 0.05) / 0.2)) : lerp(0.49, 0.17, (v - 0.36) / 0.64); if (v >= 0.36) { const f = seg(v) % 1; r *= 0.94 + 0.10 * Math.pow(f, 1.6); } return r; };
  G.add(new THREE.Mesh(tubeAlong(back, 260, 64, (v, a) => rad(v) * (1 + 0.05 * Math.cos(2 * a)), (v, a) => { const f = seg(v) % 1; let c = mixc(A, B, v < 0.36 ? 0.25 * (0.5 + 0.5 * Math.sin(v * 60)) : Math.exp(-(((f - 0.35) / 0.28) ** 2)) * 0.85); return mixc(c, C, v >= 0.36 ? Math.exp(-(((f - 0.97) / 0.06) ** 2)) * 0.9 : Math.exp(-(((v - 0.355) / 0.006) ** 2))); }, 0.8), vmat(0.38)));
  // 이마뿔, 눈, 더듬이
  put(G, new THREE.Mesh(thin([[-1.35, 0.78, 0], [-1.75, 0.92, 0], [-2.12, 0.98, 0]], 0.075, 0.008, C), vmat(0.4))); for (let i = 0; i < 5; i++) put(G, mesh(new THREE.ConeGeometry(0.022, 0.09, 10), '#B8431C'), [-1.5 - i * 0.11, 0.89 + i * 0.024, 0], null, [0, 0, 0.5]);
  for (const s of [1, -1]) { put(G, new THREE.Mesh(thin([[-1.42, 0.58, 0.2 * s], [-1.58, 0.66, 0.33 * s]], 0.05, 0.045, A, 8), vmat(0.5))); put(G, mesh(SPH, '#17171B', {rough: 0.12}), [-1.62, 0.68, 0.36 * s], 0.115); put(G, mesh(SPH, '#F2F2F2', {rough: 0.3}), [-1.68, 0.73, 0.44 * s], 0.026);
    G.add(new THREE.Mesh(thin([[-1.62, 0.42, 0.14 * s], [-2.05, 0.72, 0.3 * s], [-2.2, 1.5, 0.5 * s], [-1.6, 2.15, 0.7 * s], [-0.5, 2.3, 0.85 * s], [0.5, 2.0, 0.9 * s]], 0.032, 0.007, C, 90), vmat(0.45)));
    G.add(new THREE.Mesh(thin([[-1.64, 0.36, 0.1 * s], [-2.05, 0.42, 0.2 * s], [-2.42, 0.72, 0.3 * s], [-2.55, 1.08, 0.35 * s]], 0.026, 0.006, C, 50), vmat(0.45)));
    G.add(new THREE.Mesh(surf(16, 16, (u, v) => { const L = 0.62 * v, w = 0.13 * Math.sin(Math.PI * Math.pow(v, 0.8)); return {p: [-1.58 - L, 0.38 - 0.10 * v + 0.05 * Math.cos((u - 0.5) * 3), s * 0.18 + (u - 0.5) * 2 * w * 0.6 + s * 0.1 * v], c: mixc(A, B, v)}; }), vmat(0.45)));
    // 걷는 다리 다섯, 배다리 다섯
    // 걷는 다리는 머리가슴 배 쪽 껍데기 안에서 시작한다(뿌리를 등 곡선에서 계산 — 허공에 뜨지 않게)
    for (let i = 0; i < 5; i++) { const q = 0.09 + i * 0.056, c = back.getPointAt(q), n = back.getTangentAt(q), r = rad(q) * 0.52, x = c.x + n.y * r, y = c.y - n.x * r, l = 1 - 0.06 * i; G.add(new THREE.Mesh(thin([[x, y, 0.17 * s], [x - 0.1, y - 0.3, 0.3 * s], [x - 0.16, -0.14 * l, 0.42 * s], [x - 0.05, -0.55 * l, 0.5 * s], [x - 0.24, -0.98 * l, 0.44 * s]], 0.062, 0.014, mixc(A, B, 0.35), 44), vmat(0.45))); }
    for (let i = 0; i < 5; i++) { const q = 0.43 + i * 0.095, c = back.getPointAt(q), t = back.getTangentAt(q), n = vec(-t.y, t.x, 0).multiplyScalar(-1), r = rad(q) * 0.55; const a = c.clone().addScaledVector(n, r), b = a.clone().addScaledVector(n, 0.42).addScaledVector(t, 0.12); G.add(new THREE.Mesh(thin([[a.x, a.y, 0.12 * s], [(a.x + b.x) / 2 + 0.01, (a.y + b.y) / 2, 0.2 * s], [b.x, b.y, 0.2 * s]], 0.07, 0.03, mixc(A, B, 0.5), 16), vmat(0.5))); } }
  // 꼬리 부채
  const e = back.getPointAt(1), t = back.getTangentAt(1), ang = Math.atan2(t.y, t.x); for (const [o, L, z] of [[0, 0.62, 0], [0.42, 0.66, 0.16], [-0.42, 0.66, -0.16], [0.8, 0.56, 0.26], [-0.8, 0.56, -0.26]]) { const g = surf(20, 24, (u, v) => { const w = 0.17 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(v, 0.02, 0.995), 0.75)), 0.7), x = L * v, y = (u - 0.5) * 2 * w, ca = Math.cos(ang), sa = Math.sin(ang), zz = Math.sin(o) * x + y * Math.cos(o), xx = Math.cos(o) * x - y * Math.sin(o); return {p: [e.x + ca * xx, e.y + sa * xx, zz + 0.02 * Math.cos((u - 0.5) * 9)], c: mixc(A, v > 0.8 ? C : B, v > 0.8 ? (v - 0.8) / 0.2 : 0.4 * v)}; }); G.add(new THREE.Mesh(g, vmat(0.42))); }
  return G; });
/** 새우: 가운데 p, 배율, y 회전(라디안) */
export function shrimp(p, s, ry = 0, rz = 0) { const g = SHRIMP.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.set(0, ry, rz); return g; }

// ---- 고래: 머리 오른쪽 아님 — 머리는 -x 쪽 ----
const WHALE = pool(() => { const G = new THREE.Group(), top = lin('#3C6288'), mid = lin('#4E7CA6'), bel = lin('#DDE3E6'), dk = lin('#27425E');
  const ax = v => { const x = -2.3 + 4.5 * v; return [x, 0.62 * Math.pow(clamp((v - 0.55) / 0.45), 1.8)]; }, H = v => 0.92 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(v), 0.62))), 0.62) * (1 - 0.35 * smooth((v - 0.55) / 0.45)) + 0.06 * clamp(v * 30), Wd = v => H(v) * lerp(0.98, 0.62, smooth((v - 0.5) / 0.5));
  G.add(new THREE.Mesh(surf(200, 260, (u, v0) => { const v = Math.pow(v0, 1.7), a = 2 * Math.PI * u, [x, y] = ax(v), cy = Math.sin(a), cz = Math.cos(a); let r = 1; const under = smooth((-cy - 0.12) / 0.3) * smooth((v - 0.03) / 0.08) * (1 - smooth((v - 0.42) / 0.14)); r -= under * 0.032 * (0.5 + 0.5 * Math.cos(a * 34)); const jaw = v < 0.36 ? Math.exp(-(((cy + 0.22 + 0.5 * (v - 0.2) * (v > 0.2 ? 1 : 0)) / 0.028) ** 2)) * (1 - smooth((v - 0.27) / 0.05)) : 0; r -= 0.03 * jaw;
    const edge = -0.2 + 0.55 * smooth((v - 0.55) / 0.35) * -1 + 0.05 * Math.sin(v * 22); let c = mixc(bel, mixc(mid, top, smooth(cy * 1.3)), smooth((cy - edge) / 0.14)); c = mixc(c, dk, jaw * 0.85 + under * 0.4 * (0.5 - 0.5 * Math.cos(a * 34)) * 0.8); c = mixc(c, bel, 0.12 * smooth((cy - 0.05) / 0.2) * smooth((noise(x * 5, cy * 4, cz * 4) - 0.46) / 0.14)); return {p: [x, y + cy * H(v) * r, cz * Wd(v) * r], c}; }, true), vmat(0.42)));
  for (const s of [1, -1]) { put(G, mesh(SPH, '#DDE3E6', {rough: 0.6}), [-1.3, 0.06, 0.875 * s], [0.13, 0.105, 0.06]); put(G, mesh(SPH, '#15161A', {rough: 0.12}), [-1.31, 0.06, 0.905 * s], [0.08, 0.08, 0.05]); put(G, mesh(SPH, '#F2F2F2', {rough: 0.3}), [-1.34, 0.095, 0.948 * s], 0.02);
    // 가슴지느러미
    G.add(new THREE.Mesh(surf(24, 30, (u, v) => { const w = 0.3 * Math.pow(1 - v, 0.55) * (0.75 + 0.35 * Math.sin(Math.PI * v)), th = (u < 0.5 ? 1 : -1) * 0.05 * Math.sin(2 * Math.PI * Math.abs(u - 0.5) * 1) * (1 - v), k = u < 0.5 ? u * 2 : 2 - u * 2; return {p: [-0.75 + 0.55 * v + (k - 0.5) * 2 * w, -0.42 - 0.62 * v + th, s * (0.7 + 0.72 * v)], c: mixc(top, dk, 0.3)}; }), vmat(0.45))); }
  // 꼬리지느러미, 등지느러미
  const [ex, ey] = ax(0.985); for (const s of [1, -1]) G.add(new THREE.Mesh(surf(24, 30, (u, v) => { const k = u < 0.5 ? u * 2 : 2 - u * 2, sg = u < 0.5 ? 1 : -1, w = 0.34 * Math.pow(1 - v, 0.6) + 0.02, sweep = 0.55 * v * v + 0.12 * v, th = sg * 0.055 * Math.sin(Math.PI * k) * (1 - v * 0.8); return {p: [ex + 0.05 + sweep + (k - 0.45) * 2 * w * 0.8, ey + 0.10 + 0.32 * v - 0.12 * v * v + th, s * v * 1.12], c: mixc(top, dk, 0.35)}; }), vmat(0.45)));
  G.add(new THREE.Mesh(surf(20, 16, (u, v) => { const k = u < 0.5 ? u * 2 : 2 - u * 2, sg = u < 0.5 ? 1 : -1, w = 0.26 * (1 - v) + 0.01; return {p: [0.78 + 0.34 * v * v + (k - 0.5) * 2 * w, H(0.69) + 0.05 + 0.05 * 0 + 0.30 * v - 0.03, sg * 0.05 * Math.sin(Math.PI * k) * (1 - v)], c: mixc(top, dk, 0.3)}; }), vmat(0.45)));
  return G; });
export function whale(p, s, ry = 0, rz = 0) { const g = WHALE.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.set(0, ry, rz); return g; }

// ---- 밥그릇 ----
const BOWL = pool(() => { const G = new THREE.Group(); put(G, mesh(lathe([[0, -1.02], [0.55, -1.02], [0.6, -0.98], [0.6, -0.86], [0.95, -0.72], [1.4, -0.3], [1.62, 0.2], [1.66, 0.26], [1.6, 0.27], [1.5, 0.1], [0, 0.05]], 120), '#C9D3DA', {rough: 0.32, side: THREE.DoubleSide})); for (const [y, r] of [[0.06, 1.592], [-0.02, 1.565]]) put(G, mesh(new THREE.TorusGeometry(r, 0.02, 10, 140), '#4E7CA6', {rough: 0.4}), [0, y, 0], null, [Math.PI / 2, 0, 0]);
  // 밥: 알갱이 여러 개를 한 메시로
  const base = new THREE.SphereGeometry(1, 9, 7), rnd = seeded(5), pos = [], nor = [], idx = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = vec(0, 0, 0), nm = vec(0, 0, 0), top = (r) => 0.12 + 0.52 * Math.pow(Math.max(0, 1 - (r / 1.56) ** 2), 0.7); let b = 0;
  for (let i = 0; i < 2300; i++) { const r = 1.55 * Math.sqrt((i + 0.5) / 2300), a = i * 2.39996 + rnd() * 0.3; q.setFromEuler(new THREE.Euler(rnd() * 0.9 - 0.45, rnd() * 6.28, rnd() * 0.9 - 0.45)); m.compose(vec(r * Math.cos(a), top(r) + rnd() * 0.05, r * Math.sin(a)), q, vec(0.082, 0.036, 0.036)); const P = base.attributes.position, N = base.attributes.normal; for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m); nm.fromBufferAttribute(N, k).divide(vec(0.082, 0.036, 0.036)).applyQuaternion(q).normalize(); pos.push(v.x, v.y, v.z); nor.push(nm.x, nm.y, nm.z); } for (const t of base.index.array) idx.push(t + b); b += P.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); G.add(new THREE.Mesh(g, mat('#EFECE4', {roughness: 0.55}))); put(G, mesh(SPH, '#D8D4CA', {rough: 0.9}), [0, 0.02, 0], [1.42, 0.5, 1.42]); return G; });
export function bowl(p, s) { const g = BOWL.next(); g.position.copy(p); g.scale.setScalar(s); return g; }

// ---- 말(사람을 뜻하는 체스 말 꼴) ----
const PG = lathe([[0, 0], [0.4, 0], [0.42, 0.05], [0.4, 0.11], [0.33, 0.15], [0.3, 0.2], [0.24, 0.34], [0.185, 0.6], [0.165, 0.84], [0.19, 0.9], [0.27, 0.93], [0.27, 0.98], [0.17, 1.0], [0.12, 1.02]], 72), HEAD = new THREE.SphereGeometry(0.26, 48, 36);
const PAWN = pool(() => { const G = new THREE.Group(), m = mat('#C9C2B4', {roughness: 0.5, side: THREE.DoubleSide}); G.add(new THREE.Mesh(PG, m)); put(G, new THREE.Mesh(HEAD, m), [0, 1.22, 0]); G.userData.m = m; return G; });
export function pawn(p, s, color = '#C9C2B4') { const g = PAWN.next(); g.position.copy(p); g.scale.setScalar(s); g.userData.m.color.set(color); return g; }

// ---- 마이크, 바나나 껍질 ----
const MIC = pool(() => { const G = new THREE.Group(); put(G, mesh(lathe([[0, 0], [0.1, 0], [0.115, 0.04], [0.14, 0.9], [0.17, 1.12], [0.2, 1.2], [0, 1.2]], 56), '#3A404C', {rough: 0.45, side: THREE.DoubleSide})); put(G, mesh(new THREE.TorusGeometry(0.245, 0.035, 14, 60), '#B9B4A8', {metal: 0.6, rough: 0.3}), [0, 1.46, 0], null, [Math.PI / 2, 0, 0]); const g = lathe([[0.17, 1.18], [0.24, 1.32], [0.26, 1.46], [0.25, 1.6], [0.18, 1.74], [0.08, 1.8], [0, 1.81]], 60); put(G, mesh(g, '#6F747E', {metal: 0.3, rough: 0.5, side: THREE.DoubleSide}));
  for (let j = 0; j < 14; j++) { const y = 1.2 + j * 0.043, r = y < 1.46 ? 0.262 * Math.sqrt(1 - ((1.46 - y) / 0.42) ** 2) : 0.262 * Math.sqrt(Math.max(0, 1 - ((y - 1.46) / 0.36) ** 2)); if (r > 0.03) put(G, mesh(new THREE.TorusGeometry(r, 0.007, 6, 56), '#C9C6BE', {metal: 0.5, rough: 0.35}), [0, y, 0], null, [Math.PI / 2, 0, 0]); } for (let i = 0; i < 12; i++) { const t = put(G, mesh(new THREE.TorusGeometry(1, 0.026, 6, 60), '#C9C6BE', {metal: 0.5, rough: 0.35}), [0, 1.47, 0], [0.262, 0.345, 0.262], [0, i * Math.PI / 12, 0]); } put(G, mesh(rbox(0.07, 0.16, 0.05, 0.02, 2), '#D9662A'), [0, 0.86, 0.14]); return G; });
export function mic(p, s, rz = 0, rx = 0) { const g = MIC.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.set(rx, 0, rz); return g; }
const PEEL = pool(() => { const G = new THREE.Group(), out = lin('#E3B53A'), inn = lin('#F0E3BE'), br = lin('#6B4A22');
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5, cv = v => { const r = 0.06 + 1.18 * Math.pow(v, 0.9), y = 0.62 * Math.cos(clamp(v * 1.35, 0, 1) * Math.PI / 2) * (1 - 0.15 * v) + 0.04 + 0.14 * Math.pow(clamp((v - 0.78) / 0.22), 2); return [r, y]; }; for (const side of [0, 1]) G.add(new THREE.Mesh(surf(18, 40, (u, v) => { const [r, y] = cv(v), w = 0.27 * Math.pow(Math.sin(Math.PI * clamp(0.13 + 0.86 * v, 0, 0.995)), 0.6), z = (u - 0.5) * 2 * w, arch = 0.09 * (1 - (2 * u - 1) ** 2), yy = y + arch - side * 0.035, ca = Math.cos(a), sa = Math.sin(a); const spot = noise(r * 6 + i * 3, z * 9, 2) > 0.45 ? 0.4 : 0; return {p: [ca * r - sa * z, yy, sa * r + ca * z], c: side ? inn : mixc(out, br, Math.max(spot, smooth((v - 0.93) / 0.07)))}; }), vmat(0.55))); }
  G.add(new THREE.Mesh(thin([[0, 0.6, 0], [0.02, 0.8, 0], [0.1, 1.02, 0.02]], 0.13, 0.075, mixc(out, br, 0.12), 24), vmat(0.55))); put(G, mesh(SPH, '#5A3E1E'), [0.105, 1.03, 0.02], [0.078, 0.035, 0.078]); return G; });
export function peel(p, s, ry = 0) { const g = PEEL.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.y = ry; return g; }

// ---- 뇌: 왼쪽에서 본 모습(앞 = -x, 위 = +y, 왼쪽 반구 = +z) ----
const brainR = blobR([[[0, 0.12, 0], 1, [1.38, 0.95, 1.02]], [[-0.45, 0.02, 0.1], 0.86, [1.05, 0.95, 1.0]], [[-0.38, -0.5, 0.52], 0.40, [1.25, 0.85, 0.85]], [[0.12, -0.46, 0.60], 0.40, [1.5, 0.8, 0.8]], [[-0.38, -0.5, -0.52], 0.40, [1.25, 0.85, 0.85]], [[0.12, -0.46, -0.60], 0.40, [1.5, 0.8, 0.8]], [[0.95, -0.02, 0], 0.55, [0.9, 0.9, 1.2]]], 16);
const fold = p => { const w = 0.3, q = [p[0] + w * noise(p[0] * 1.3 + 7, p[1] * 1.3, p[2] * 1.3), p[1] + w * noise(p[0] * 1.3, p[1] * 1.3 + 9, p[2] * 1.3), p[2] + w * noise(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3 + 5)]; const n = noise(q[0] * 4.6 + 11, q[1] * 4.6, q[2] * 4.6) + 0.4 * noise(q[0] * 8.6 + 3, q[1] * 8.6, q[2] * 8.6); return Math.exp(-Math.pow(Math.abs(n) / 0.17, 1.5)); };
export const IFG = [-1.02, -0.03, 0.60];   // 왼쪽 앞아래이마 자리(앞 = -x). 그림의 자리이지 해부 좌표가 아니다
const BRAINDATA = (() => { let c = null; return () => c ??= (() => { const A = lin('#C79C90'), D = lin('#6E3F3C'), L = lin('#E2BFB2'); const f = lift => surf(620, 340, (u, v) => { const d = sph(u, v), r = brainR(d), b = d.map(x => x * r), g = fold(b), fis = Math.exp(-((d[2] / 0.035) ** 2)) * smooth((d[1] + 0.25) / 0.4), syl = Math.exp(-(((b[1] + 0.22 - 0.24 * (b[0] + 0.35)) / 0.045) ** 2)) * smooth((b[0] + 1.0) / 0.15) * (1 - smooth((b[0] - 0.5) / 0.3)) * smooth((Math.abs(b[2]) - 0.4) / 0.2), gg = Math.min(1, Math.max(g, syl * 1.1, fis)); const k = 1 - 0.075 * g - 0.12 * syl - 0.16 * fis + lift; return {p: b.map(x => x * k), c: lift ? [1, 1, 1].map(() => { const e = Math.hypot(b[0] * k - IFG[0], b[1] * k - IFG[1], b[2] * k - IFG[2]); return Math.exp(-((e / 0.3) ** 2)) * (1 - 0.6 * gg); }) : mixc(mixc(A, L, 0.5 + 0.5 * noise(b[0] * 2, b[1] * 2, b[2] * 2)), D, gg * 0.9)}; }, true, true); return {body: f(0), hot: f(0.006)}; })(); })();
const CEREB = () => { const A = lin('#B98A80'), D = lin('#6E3F3C'); return surf(160, 110, (u, v) => { const d = sph(u, v), s = 0.5 + 0.5 * Math.cos(d[1] * 46 + 3 * noise(d[0] * 3, d[1] * 2, d[2] * 3)); const r = 1 - 0.05 * s; return {p: [0.92 + d[0] * 0.5 * r, -0.66 + d[1] * 0.36 * r, d[2] * 0.72 * r], c: mixc(A, D, s * 0.75)}; }, true, true); };
const BRAIN = pool(() => { const G = new THREE.Group(), D = BRAINDATA(), m = vmat(0.55, {side: THREE.FrontSide}), b = new THREE.Mesh(D.body, m); G.add(b); const c = new THREE.Mesh(CEREB(), vmat(0.6)); G.add(c); const st = new THREE.Mesh(thin([[0.35, -0.55, 0], [0.42, -0.95, 0], [0.55, -1.45, 0]], 0.24, 0.15, lin('#C79C90'), 30), vmat(0.6)); G.add(st);
  const hot = new THREE.Mesh(D.hot, glowMat('#FF7A2A', 1)); hot.material.vertexColors = true; hot.material.side = THREE.FrontSide; G.add(hot); G.userData = {m, hot, cm: c.material, sm: st.material}; return G; });
/** 뇌: 배율, 회전, 앞아래이마 빛 q, 투명도 a(깊은 곳을 보일 때) */
export function brain(p, s, ry, q = 0, a = 1) { const g = BRAIN.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.set(0.06, ry, 0); const U = g.userData; for (const m of [U.m, U.cm, U.sm]) { m.opacity = a; m.transparent = a < 0.999; m.depthWrite = a >= 0.999; } U.hot.visible = q > 0.02; U.hot.material.color.setRGB(...lin('#FF7A2A').map(v => v * 1.5 * q)); g.updateMatrixWorld(true); return v => g.localToWorld(vec(...v)); }

// ---- 그래프 판, 막대, 공, 빛 ----
const BXS = pool(() => new THREE.Mesh(BOX, mat('#ffffff'))), BLS = pool(() => new THREE.Mesh(SPH, mat('#ffffff'))), CLS = pool(() => new THREE.Mesh(CYL, mat('#ffffff'))), RBX = pool(() => new THREE.Mesh(rbox(1, 1, 0.12, 0.04), mat('#ffffff')));
const setm = (m, c, o) => { m.material.color.set(c); m.material.roughness = o.rough ?? 0.7; m.material.opacity = o.a ?? 1; m.material.transparent = (o.a ?? 1) < 0.999; return m; };
export function box(p, s, c, o = {}) { const m = BXS.next(); m.position.copy(p); m.scale.set(...s); if (o.r) m.rotation.set(...o.r); return setm(m, c, o); }
export function ball(p, r, c, o = {}) { const m = BLS.next(); m.position.copy(p); Array.isArray(r) ? m.scale.set(...r) : m.scale.setScalar(r); return setm(m, c, o); }
export function cyl(a, b, r, c, o = {}) { const m = CLS.next(), d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, d.length(), r); m.quaternion.setFromUnitVectors(Yv, d.normalize()); return setm(m, c, o); }
export function plate(p, s, c, o = {}) { const m = RBX.next(); m.position.copy(p); m.scale.set(s[0], s[1], s[2] / 0.12); return setm(m, c, o); }
const TB = new Map();
const TUBES = pool(() => new THREE.Mesh(new THREE.BufferGeometry(), mat('#ffffff'))), GTUBES = pool(() => new THREE.Mesh(new THREE.BufferGeometry(), glowMat('#ffffff', 1)));
export function tube(P, r, c, o = {}) { const m = TUBES.next(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), o.n ?? P.length * 8, r, 14); return setm(m, c, o); }
export function glowTube(P, r, c, k = 1) { for (const [q, f] of [[1, 0.45], [0.42, 1.3]]) { const m = GTUBES.next(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), P.length * 6, r * q, 10); m.material.color.setRGB(...lin(c).map(v => v * k * f)); } }
const GB = pool(() => new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), glowMat('#ffffff', 1)));
export function glowBall(p, r, c, k = 1) { for (const [q, f] of [[1, 0.35], [0.55, 1.1]]) { const m = GB.next(); m.position.copy(p); m.scale.setScalar(r * q); m.material.color.setRGB(...lin(c).map(v => v * k * f)); } }
export {lerp, clamp, smooth};
