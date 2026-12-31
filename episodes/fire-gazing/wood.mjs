// 장작 속(three.js): 세포벽으로 둘러싸인 칸마다 물이 들어 있고, 열이 올라오면 수증기로 부풀어 벽을 밀다가 갈라진다.
import {THREE, drawThree, mat, glowMat} from '../../pipeline/render/three3d.mjs';
import {clamp, lerp, smooth, easeOut, mix} from '../../pipeline/render/index.mjs';
const h = (i, s) => { const a = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return a - Math.floor(a); };
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.1, 200);
const R = 0.8, SX = Math.sqrt(3) * R, SY = 1.5 * R, D = 2.6, cells = [];
/** 이웃 칸과 함께 쓰는 꼭짓점을 자리마다 조금씩 흔들어, 나무 세포처럼 고르지 않은 칸을 만든다. k 는 안쪽으로 줄이는 비율 */
function cellShape(x, y, k, round = 0) {
  const P = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, px = x + Math.cos(a) * R, py = y + Math.sin(a) * R, id = Math.round(px * 40) * 7.13 + Math.round(py * 40) * 3.71; P.push([px + (h(id, 51) - 0.5) * 0.46 * R - x, py + (h(id, 52) - 0.5) * 0.46 * R - y]); }
  const s = new THREE.Shape(), Q = P.map(p => [p[0] * k, p[1] * k]);
  if (!round) Q.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p));
  else Q.forEach((p, i) => { const n = Q[(i + 1) % 6], v = Q[(i + 5) % 6], f = 0.30, a = [lerp(p[0], v[0], f), lerp(p[1], v[1], f)], b = [lerp(p[0], n[0], f), lerp(p[1], n[1], f)]; s[i ? 'lineTo' : 'moveTo'](...a); s.quadraticCurveTo(p[0], p[1], ...b); });
  s.closePath(); return s;
}
const root = new THREE.Group(); scene.add(root);
const ROWS = 13, COLS = 9, BC = {x: 0.4, y: 2.2};   // 터지는 자리
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const id = r * COLS + c, x = (c - (COLS - 1) / 2 + (r % 2 ? 0.25 : -0.25)) * SX, y = (r - (ROWS - 1) / 2) * SY, wall = cellShape(x, y, 0.988), hole = cellShape(x, y, 0.70 + 0.12 * h(id, 1), 1);
  wall.holes.push(hole);
  const g = new THREE.Group(); g.position.set(x, y, 0);
  const m = mat('#6E5238', {roughness: 0.92}), ring = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, {depth: D, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.07, bevelSegments: 2, steps: 1, curveSegments: 4}), m); ring.position.z = -D; g.add(ring);
  const back = new THREE.Mesh(new THREE.CircleGeometry(R * 0.8, 6), mat('#3A2817', {roughness: 0.95})); back.position.z = -D + 0.08; g.add(back);
  const wet = h(id, 5) > 0.22, wm = mat('#2F638F', {roughness: 0.5}), water = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.66, R * 0.66, 1.5, 16), wm); water.rotation.x = Math.PI / 2; water.position.z = -1.35; if (wet) g.add(water);
  const vap = []; if (wet) for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.115, 9, 6), mat('#A9C4D6', {roughness: 0.6})); v.visible = false; g.add(v); vap.push(v); }
  root.add(g); const dx = x - BC.x, dy = y - BC.y; cells.push({id, g, m, water, wm, wet, vap, x, y, d: Math.hypot(dx, dy), dx, dy, tone: mix('#6B4F36', '#7E6145', h(id, 61))});
}
const sparks = Array.from({length: 46}, (_, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), glowMat('#FFB45A', 3)); s.visible = false; scene.add(s); return {m: s, a: h(i, 11) * 6.283, v: 4 + 13 * h(i, 12) ** 2, z: 3 + 9 * h(i, 13), l: 0.35 + 0.75 * h(i, 14), r: 0.035 + 0.06 * h(i, 15)}; });
const chips = Array.from({length: 13}, (_, i) => { const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.16 + 0.22 * h(i, 21)), mat(i % 3 ? '#5C4028' : '#2A1E16', {roughness: 0.9})); s.visible = false; scene.add(s); return {m: s, a: h(i, 22) * 6.283, v: 2 + 6 * h(i, 23), z: 4 + 7 * h(i, 24), w: 4 + 9 * h(i, 25)}; });
/** 압력 0~1.  q = {heat, steam, swell, burst} 의 시각 */
export function pressure(t, q) { const p = 0.05 + 0.12 * smooth((t - q.heat) / 1.2) + 0.45 * smooth((t - q.steam) / (q.swell - q.steam + 0.4)) + 0.38 * smooth((t - q.swell) / (q.burst - q.swell)); return t < q.burst ? p : p * Math.exp(-(t - q.burst) * 9) + 0.05; }
export function drawWood(stage, t, q, alpha, rect) {
  if (alpha <= 0.01) return null;
  const b = t - q.burst, open = b > 0 ? easeOut(clamp(b / 0.30)) : 0, P = pressure(t, q);
  for (const k of cells) {
    const front = clamp((t - q.heat + 1.2) / (q.burst - q.heat) * 1.35 - (k.y + 6) / 12 * 0.55), hot = smooth(front), wob = b < 0 ? 0.035 * P * P * Math.sin(t * 41 + k.id * 2.1) : 0;
    const bul = b < 0 ? 0.05 * P * Math.exp(-k.d * k.d / 9) : 0, push = open * 1.45 * Math.exp(-k.d / 2.3), n = Math.max(0.35, k.d);
    const up = k.dx * 0.75 + (k.dy > 0 ? 0.2 : -0.2);   // 비스듬한 금을 따라 갈라진다
    k.g.position.set(k.x + (k.dx / n) * push + Math.sign(up) * open * 0.30 + wob, k.y + (k.dy / n) * push * 0.7 + wob * 0.6, bul * 3 + push * 0.8);
    k.g.rotation.z = open * 0.35 * Math.exp(-k.d / 2) * (h(k.id, 31) - 0.5) * 2;
    k.m.color.set(mix(mix(k.tone, '#3A291C', hot * 0.9), '#15110F', smooth((hot - 0.75) * 3) * smooth((2.5 - k.y) / 6)));
    if (!k.wet) continue;
    const vapT = smooth((t - q.steam + 0.6 - (k.y + 6) * 0.10 - h(k.id, 6) * 0.4) / 1.5), left = 1 - 0.92 * vapT;
    k.water.visible = left > 0.12 && b < 0.5; k.water.scale.set(0.55 + 0.45 * left, left, 0.55 + 0.45 * left); k.water.position.z = -1.35 - (1 - left) * 0.7; k.wm.color.set(mix('#2F638F', '#6E9CBD', vapT));
    const gone = b > 0 ? smooth(b / 0.5) * Math.exp(-k.d / 5) : 0;
    k.vap.forEach((v, i) => {
      const on = clamp(vapT * 9 - i); v.visible = on > 0.02 && gone < 0.97; if (!v.visible) return;
      const sp = 1.6 + 4.2 * P, a = t * sp * (0.7 + 0.6 * h(k.id * 9 + i, 41)) + 6.28 * h(k.id * 9 + i, 42), rr = 0.33 * (0.35 + 0.65 * h(k.id * 9 + i, 43)), sc = on * (0.62 + 0.62 * P) * (1 - gone);
      v.position.set(Math.cos(a) * rr, Math.sin(a * 1.31 + i) * rr, -0.55 - 0.75 * (0.5 + 0.5 * Math.sin(a * 0.83 + i * 2)) + gone * 5); v.scale.setScalar(sc);
    });
  }
  sparks.forEach(s => { const on = b > 0 && b < s.l; s.m.visible = on; if (!on) return; const e = 1 - Math.exp(-b * 2.6); s.m.position.set(BC.x + Math.cos(s.a) * s.v * e * 0.8, BC.y + Math.sin(s.a) * s.v * e * 0.8 - 3 * b * b, 0.3 + s.z * e * 0.6); s.m.scale.setScalar(s.r * (1 - b / s.l * 0.7)); });
  chips.forEach((s, i) => { const on = b > 0 && b < 2.2; s.m.visible = on; if (!on) return; s.m.position.set(BC.x + Math.cos(s.a) * s.v * b * 0.9, BC.y + Math.sin(s.a) * s.v * b * 0.9 - 6 * b * b, 0.4 + s.z * b * 0.45); s.m.rotation.set(b * s.w, b * s.w * 0.7, i); });
  const kick = b > 0 ? Math.exp(-b * 7) * 0.12 : 0, yaw = -0.34 + 0.05 * Math.sin(t * 0.5);
  cam.position.set(Math.sin(yaw) * 25, 2.6, Math.cos(yaw) * 25 - kick * 6); cam.lookAt(0, 1.1, -0.6);
  return drawThree(stage, scene, cam, {alpha, rect, gain: 1});
}
