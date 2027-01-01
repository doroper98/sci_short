// 새해 인사 — 3D 무대. 카메라·색·물건 창고는 124 아재개그 world3d.mjs 에서 옮겨 왔다.
// 이 편의 물체: 휴대폰 둘(AI, 친구), 말풍선, 종이컵 전화, 말(사람을 뜻하는 체스 말 꼴), 분포 곡선 판, 편지 봉투, 기둥. 글자는 2D(scenes.mjs)가 면에 붙여 그린다.
import {THREE, drawThree, mat, glowMat} from '../../pipeline/render/three3d.mjs';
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

// ---- 휴대폰: 가운데 원점, 너비 2.3 · 높이 4.6, 화면은 +z ----
export const PH = {w: 2.3, h: 4.6, z: 0.15};
const PHBODY = rbox(PH.w, PH.h, 0.26, 0.3, 6), PHSCR = rbox(PH.w - 0.16, PH.h - 0.16, 0.03, 0.24, 2);
const PHONE = pool(() => { const G = new THREE.Group(), b = mat('#33363E', {roughness: 0.42, metalness: 0.25}), s = mat('#15181E', {roughness: 0.55}); G.add(new THREE.Mesh(PHBODY, b)); put(G, new THREE.Mesh(PHSCR, s), [0, 0, 0.128]);
  put(G, mesh(BOX, b), [PH.w / 2 + 0.012, 0.75, 0], [0.04, 0.5, 0.09]); put(G, mesh(BOX, b), [-PH.w / 2 - 0.012, 0.95, 0], [0.04, 0.32, 0.09]); put(G, mesh(BOX, b), [-PH.w / 2 - 0.012, 0.5, 0], [0.04, 0.32, 0.09]); G.userData = {b, s}; return G; });
/** 휴대폰을 놓고, 그 안의 자리(x, y, z) → 세계 좌표 함수를 돌려준다 */
export function phone(p, s = 1, rot = [0, 0, 0], o = {}) { const g = PHONE.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.set(...rot); g.userData.b.color.set(o.body ?? '#33363E'); g.userData.s.color.set(o.screen ?? '#15181E'); g.updateMatrixWorld(true); const q = g.quaternion.clone(), M = g.matrixWorld.clone(); return {at: (x, y, z = PH.z) => vec(x, y, z).applyMatrix4(M), q, s}; }

// ---- 말풍선: 크기별 기하를 한 번만 만든다 ----
const BGEO = new Map(), bgeo = (w, h) => { const k = w.toFixed(2) + 'x' + h.toFixed(2); if (!BGEO.has(k)) BGEO.set(k, rbox(w, h, 0.09, Math.min(0.17, h * 0.42), 4)); return BGEO.get(k); };
const BUB = pool(() => new THREE.Mesh(BOX, mat('#ffffff'))), TAIL = new THREE.ConeGeometry(0.085, 0.2, 20), TAILS = pool(() => new THREE.Mesh(TAIL, mat('#ffffff')));
/** 휴대폰 F 위의 말풍선(가운데 x, y). side -1 왼쪽 꼬리, 1 오른쪽 꼬리, 0 없음 */
export function bubble(F, x, y, w, h, c, o = {}) { const k = o.k ?? 1; if (k < 0.02) return; const m = BUB.next(); m.geometry = bgeo(w, h); m.position.copy(F.at(x, y, (o.z ?? 0.24))); m.quaternion.copy(F.q); m.scale.setScalar(F.s * k); setm(m, c, {rough: 0.55, a: o.a});
  if (o.side) { const q = TAILS.next(); q.position.copy(F.at(x + o.side * k * (w / 2 - 0.02), y - k * (h / 2 - 0.1), (o.z ?? 0.24) - 0.01)); q.quaternion.copy(F.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -o.side * 2.05))); q.scale.set(F.s * k, F.s * k, F.s * k * 0.45); setm(q, c, {rough: 0.55, a: o.a}); } }
/** 휴대폰 F 위의 판(키보드 자판, 입력 줄) */
export function key(F, x, y, w, h, c, z = 0.17) { const m = RBX.next(); m.position.copy(F.at(x, y, z)); m.quaternion.copy(F.q); m.scale.set(w * F.s, h * F.s, 0.5 * F.s); return setm(m, c, {rough: 0.75}); }
const GBX = pool(() => new THREE.Mesh(BOX, glowMat('#ffffff', 1)));
export function glowBox(F, x, y, w, h, c, k = 1, z = 0.2) { const m = GBX.next(); m.position.copy(F.at(x, y, z)); m.quaternion.copy(F.q); m.scale.set(w * F.s, h * F.s, 0.02 * F.s); m.material.color.setRGB(...lin(c).map(v => v * k)); }

// ---- 종이컵(실 전화) ----
const CUPG = lathe([[0.0, 0.0], [0.44, 0.0], [0.47, 0.03], [0.62, 1.02], [0.66, 1.06], [0.64, 1.1], [0.6, 1.07], [0.45, 0.07], [0.0, 0.05]], 96), BANDG = new THREE.CylinderGeometry(0.585, 0.525, 0.4, 96, 1, true);
const CUP = pool(() => { const G = new THREE.Group(); G.add(new THREE.Mesh(CUPG, mat('#E9DFCF', {roughness: 0.8, side: THREE.DoubleSide}))); const b = new THREE.Mesh(BANDG, mat('#E07A34', {roughness: 0.8})); b.position.y = 0.6; G.add(b); G.userData.b = b.material; return G; });
/** 컵: 바닥 가운데 p, 입이 dir 쪽을 본다 */
export function cup(p, s, dir, c) { const g = CUP.next(); g.position.copy(p); g.scale.setScalar(s); g.quaternion.setFromUnitVectors(Yv, dir.clone().normalize()); g.userData.b.color.set(c); return g; }

// ---- 봉투: 가운데 원점, 1 × 0.68 ----
const FLAP = (() => { const g = new THREE.BufferGeometry(), a = [-0.48, 0.32, 0.0], b = [0.48, 0.32, 0.0], c = [0, -0.06, 0.035]; g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b, ...a, ...b, ...c], 3)); g.computeVertexNormals(); return g; })(), EB = rbox(1, 0.68, 0.06, 0.05, 3), SEAL = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 28);
const ENV = pool(() => { const G = new THREE.Group(), m = mat('#E9DFCF', {roughness: 0.8}), f = mat('#CFC3AE', {roughness: 0.8, side: THREE.DoubleSide}), s = mat('#E07A34', {roughness: 0.6}); G.add(new THREE.Mesh(EB, m)); put(G, new THREE.Mesh(FLAP, f), [0, 0, 0.034]); put(G, new THREE.Mesh(SEAL, s), [0, -0.03, 0.075], 1, [Math.PI / 2, 0, 0]); G.userData = {m, f, s}; return G; });
const C1 = new THREE.Color(), C2 = new THREE.Color(), mixh = (a, b, q) => C1.set(a).lerp(C2.set(b), clamp(q));
/** q 0 = 아직 안 보냄(회색), 1 = 보냄(따뜻한 색) */
export function envelope(p, s, rot = [0, 0, 0], q = 1) { const g = ENV.next(); g.position.copy(p); g.scale.setScalar(s); g.rotation.set(...rot); g.userData.m.color.copy(mixh('#6B6862', '#F0DCC0', q)); g.userData.f.color.copy(mixh('#55524D', '#DDB78E', q)); g.userData.s.color.copy(mixh('#4B4844', '#E8701E', q)); return g; }
