// 126 젓가락 팔 — 대기권에 들어올 때의 플라스마. 좌표는 기체 좌표(미터, +x = 타일을 두른 배, +y = 코).
// 기체 앞에서 세게 눌린 공기가 달아올라 배를 감싸고, 어깨를 돌아 뒤로 흘러 나간다. 겹친 껍질 K 장이 빛을 더해 두께를 만든다.
import {THREE, glowMat} from '../../pipeline/render/three3d.mjs';
import {P, V, hullR} from './model3d.mjs';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
export const AOA = 64 * Math.PI / 180;                                       // 받음각(그림을 위한 어림, 화면에 숫자로 적지 않는다)
export const VB = V(Math.sin(AOA), Math.cos(AOA), 0);                        // 나아가는 방향
const K = 15, NS = 110, NC = 40, NW = 26, NX = NC + 2 * NW + 1;
const h2 = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b); };
const fbm = (x, y) => 0.55 * vn(x, y) + 0.3 * vn(x * 2.1 + 7, y * 2.1 + 3) + 0.15 * vn(x * 4.3 + 1, y * 4.3 + 9);
/** 반폭(날개가 펴진 자리에서는 넓다) */
export const halfW = y => { const r = hullR(clamp(y, 0, P.H - 0.02)); return Math.max(r, P.R * (y < 20 ? 1 : 0.6) + 3.4 * ss(-0.5, 2, y) * (1 - ss(8.5, 14.5, y)), r + 3.0 * ss(38.4, 39.6, y) * (1 - ss(42, 46.6, y))); };
const CK = [[0, '#FFF0DC'], [0.12, '#FFC2B4'], [0.28, '#FF7FA0'], [0.45, '#F8488A'], [0.62, '#D42C7E'], [0.8, '#8E2482'], [1, '#3A1E72']].map(([u, c]) => [u, new THREE.Color(c)]);
const colAt = u => { let i = 0; while (i < CK.length - 2 && u > CK[i + 1][0]) i++; return CK[i][1].clone().lerp(CK[i + 1][1], clamp((u - CK[i][0]) / (CK[i + 1][0] - CK[i][0]))); };
export function buildPlasma() {
  const G = new THREE.Group(), shells = [];
  for (let k = 0; k < K; k++) { const u = k / (K - 1), d0 = lerp(0.2, 4.0, Math.pow(u, 1.25)), L = lerp(9, 62, Math.pow(u, 0.8)), n = NS * NX, p = new Float32Array(n * 3), no = new Float32Array(n * 3), base = new Float32Array(n), su = new Float32Array(n * 2), ix = [];
    for (let j = 0; j < NS; j++) { const f = j / (NS - 1), y0 = lerp(-0.6, P.H - 0.02, f), r = hullR(clamp(y0, 0, P.H - 0.02)), b = halfW(y0), tip = ss(P.H - 7, P.H, y0), dk = d0 * lerp(1, 0.8, tip), y = y0 + (y0 > P.H - 7 ? dk * 0.85 * tip : 0) - (y0 < 2 ? dk * 0.25 * (1 - y0 / 2) : 0);
      for (let i = 0; i < NX; i++) { const o = j * NX + i, c = i - NW, wk = i < NW ? (NW - i) / NW : i > NW + NC ? (i - NW - NC) / NW : 0, th = lerp(-104, 104, clamp(c / NC)) * Math.PI / 180, g = 1 + 0.85 * (th / 1.57) ** 2;
        let X = (r + dk * g) * Math.cos(th), Z = (b + dk * g * 0.75) * Math.sin(th), Y = y; if (wk > 0) { const w = Math.pow(wk, 1.25); X -= VB.x * L * w; Y -= VB.y * L * w; Z *= 1 - 0.42 * wk; }
        p[o * 3] = X; p[o * 3 + 1] = Y; p[o * 3 + 2] = Z; { const nx = Math.cos(th) / r, nz = Math.sin(th) / b, l = Math.hypot(nx, nz); no[o * 3] = nx / l; no[o * 3 + 2] = nz / l; }
        const face = Math.pow(clamp((Math.cos(th) + 0.42) / 1.42), lerp(1.5, 0.55, u)), end = ss(-0.6, 1.4, y0) * lerp(1, 0.75, tip);
        base[o] = end * (wk > 0 ? Math.pow(clamp((Math.cos(104 * Math.PI / 180) + 0.42) / 1.42), lerp(1.5, 0.55, u)) * Math.pow(1 - wk, lerp(2.6, 1.5, u)) : face); su[o * 2] = y0; su[o * 2 + 1] = wk > 0 ? 1.2 + wk * L / 9 : Math.abs(th) / 1.8; } }
    for (let j = 0; j < NS - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + NX; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, glowMat('#ffffff', 1)); m.material.vertexColors = true; G.add(m); shells.push({m, base, su, u, k, no, C: colAt(u)}); }
  /** a = 세기 0~1, t = 시계 */
  G.userData.set = (a, t, eye = V(0, 0, 1)) => { G.visible = a > 0.01; if (!G.visible) return; for (const s of shells) { const c = s.m.geometry.attributes.color.array, C = s.C, op = lerp(0.3, 0.075, Math.pow(s.u, 0.6)) * a; s.m.material.opacity = 1;
    for (let o = 0, n = s.base.length; o < n; o++) { const y = s.su[o * 2], w = s.su[o * 2 + 1], wk = w > 1.15, st = wk ? fbm(y * 1.15 + s.k * 0.23, w * 0.34 - t * 1.9) : fbm(y * 0.5 + s.k * 0.3, w * 1.2 - t * 2.6), nv = Math.abs(s.no[o * 3] * eye.x + s.no[o * 3 + 2] * eye.z), edge = lerp(1, 0.09, Math.pow(nv, 0.6)), k = s.base[o] * op * (wk ? lerp((0.62 + 0.76 * st) * edge, Math.pow(Math.max(0, 2.5 * st - 0.5), 1.5) * 2.0, ss(1.2, 1.9, w)) : (0.6 + 0.8 * st) * edge); c[o * 3] = C.r * k; c[o * 3 + 1] = C.g * k; c[o * 3 + 2] = C.b * k; }
    s.m.geometry.attributes.color.needsUpdate = true; } };
  G.visible = false; return G;
}
// ---- 앞에서 다가오는 공기: 고르게 오다가 기체 앞에서 느려지며 촘촘해지고 달아오른다 -------------------------------------------------------------
export const AIR = Array.from({length: 190}, (_, i) => { const y = lerp(-1, P.H + 1, h2(i, 1)), w = halfW(clamp(y, 0, P.H - 0.02)), z = (h2(i, 2) * 2 - 1) * (w + 1.5), r = hullR(clamp(y, 0, P.H - 0.02)), e = clamp(1 - (z / (w + 2)) ** 2); return {o: V(r * Math.sqrt(e) + 0.4, y, z), ph: h2(i, 3), sp: lerp(0.9, 1.1, h2(i, 4)), al: lerp(0.5, 1, h2(i, 5))}; });
export const airAt = p => p < 0.72 ? 40 - 34 * p / 0.72 : 6 * Math.exp(-(p - 0.72) * 7.9);
