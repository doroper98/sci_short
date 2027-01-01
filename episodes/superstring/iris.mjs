// 127 초끈이론 — 첫 화면 눈동자 그림(iris.jpg)을 만드는 코드. 사진이 아니라 계산으로 그린다: 부챗살 섬유·움푹한 자리·테두리.
//   node episodes/superstring/iris.mjs [한 변 px]      (한 번 만들어 iris.jpg 로 둔다. 장면은 그 파일을 읽는다)
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), {createCanvas} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');
export const IRIS = {span: 1.42, pupil: 0.30};   // 그림 반쪽 = 홍채 반지름 × span, 동공 = 홍채 반지름 × pupil
const N = +process.argv[2] || 3600, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = q => { q = cl(q); return q * q * (3 - 2 * q); }, lp = (a, b, q) => a + (b - a) * q;
const hs = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, f5 = t => t * t * (3 - 2 * t);
const pn = (x, y, per, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = f5(x - i), v = f5(y - j), w = k => ((k % per) + per) % per, a = w(i), b = w(i + 1); return lp(lp(hs(a + s, j), hs(b + s, j), u), lp(hs(a + s, j + 1), hs(b + s, j + 1), u), v); };
const T = 2 * Math.PI, P0 = IRIS.pupil;
// 높이(섬유의 굴곡)와 빛깔 재료
function field(x, y) {
  const r = Math.hypot(x, y), th = Math.atan2(y, x) / T + 0.5, u = (r - P0) / (1 - P0);
  if (u < -0.08 || r > 1.12) return [0, 0, 0, 0, r, u];
  const warp = 0.012 * (pn(th * 22, u * 4, 22, 11) - 0.5) + 0.006 * (pn(th * 70, u * 9, 70, 12) - 0.5), a = th + warp * (0.35 + u);
  const col = 0.27 + 0.055 * (pn(th * 26, 0, 26, 21) - 0.5) * 2 + 0.03 * (pn(th * 60, 0, 60, 22) - 0.5) * 2;   // 깃(동공 가까운 둘레의 볼록한 띠)
  const rid = (f, k, s) => { const n = pn(a * f, u * k + 7, f, s); return 1 - Math.abs(2 * n - 1); };
  const out = 0.40 * Math.pow(rid(96, 2.4, 31), 1.7) + 0.36 * Math.pow(rid(230, 3.6, 32), 1.5) + 0.24 * rid(520, 6, 33), inn = 0.62 * Math.pow(rid(120, 1.6, 34), 1.3) + 0.38 * rid(300, 3, 35), ins = 1 - sm((u - col) / 0.05), fib = lp(out, inn, ins);
  const c0 = pn(a * 17, u * 3.1 + 2, 17, 41), crypt = sm((c0 - 0.62) / 0.2) * sm((u - col + 0.02) / 0.06) * (1 - sm((u - 0.66) / 0.2));       // 움푹한 자리
  const ridge = Math.exp(-(((u - col) / 0.035) ** 2)), ruff = Math.exp(-((u / 0.022) ** 2)) * (0.6 + 0.4 * Math.sin(th * T * 74 + 3 * Math.sin(th * T * 9)));
  const fur = Math.pow(cl(1 - Math.abs(2 * pn(th * 9, u * 13 + 0.8 * pn(th * 14, 3, 14, 52), 9, 51) - 1)), 6) * sm((u - 0.6) / 0.2);
  return [fib * (1 - 0.55 * crypt) + 0.55 * ridge - 0.75 * crypt - 0.22 * fur + 0.4 * ruff, fib, crypt, ridge, r, u];
}
const S = IRIS.span, px = 2 * S / N, H = new Float32Array(N * N), A = [new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N)];
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = field((i + 0.5) * px - S, (j + 0.5) * px - S), k = j * N + i; H[k] = q[0]; A[0][k] = q[1]; A[1][k] = q[2]; A[2][k] = q[3]; }
const c = createCanvas(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), D = im.data, C = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const deep = C('#1E0F07'), brown = C('#6A3A18'), amber = C('#C77F32'), gold = C('#F0BE72'), olive = C('#6E5A34'), scl = C('#A79C94'), sclD = C('#5A4640'), vein = C('#8A3B30');
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const k = j * N + i, x = (i + 0.5) * px - S, y = (j + 0.5) * px - S, r = Math.hypot(x, y), u = (r - P0) / (1 - P0); let o = [0, 0, 0];
  if (u > -0.08) { const il = Math.max(0, i - 2), ir = Math.min(N - 1, i + 2), jl = Math.max(0, j - 2), jr = Math.min(N - 1, j + 2), K = 0.0135 / (4 * px), gx = (H[j * N + ir] - H[j * N + il]) * K, gy = (H[jr * N + i] - H[jl * N + i]) * K;
    const nz = 1 / Math.sqrt(1 + gx * gx + gy * gy), dif = cl((gx * 0.55 + gy * 0.62 + 0.62) * nz * 1.0, 0, 1.8), fib = A[0][k], cr = A[1][k], rg = A[2][k];
    const zone = Math.exp(-(((u - 0.16) / 0.20) ** 2)), base = brown.map((v, q) => lp(lp(v, amber[q], cl(0.95 * zone + 0.55 * Math.pow(fib, 1.6))), olive[q], 0.45 * sm((u - 0.45) / 0.4) * (1 - fib)));
    const caus = 1 + 1.35 * Math.pow(cl((x * 0.52 + y * 0.74) / Math.max(r, 1e-3)), 1.6) * sm((u - 0.1) / 0.4), limb = 1 - 0.93 * sm((r - 0.80) / 0.17), rim = sm((u + 0.012) / 0.05);
    let col = base.map((v, q) => lp(v, gold[q], 0.42 * Math.pow(fib, 3) + 0.35 * rg * fib)); col = col.map((v, q) => lp(v, deep[q], cl(0.74 * cr + 0.55 * Math.pow(1 - fib, 2.2)))); o = col.map(v => v * (0.16 + 1.15 * dif) * caus * limb * rim * 1.18);
    const w = sm((r - 0.965) / 0.085); if (w > 0) { const n = pn((x + 3) * 5, (y + 3) * 5, 4096, 61), vv = Math.pow(1 - Math.abs(2 * pn((x + 3) * 6 + 1.4 * n, (y + 3) * 6 - n, 4096, 62) - 1), 22) * sm((r - 1.08) / 0.2), s = scl.map((v, q) => lp(lp(v, sclD[q], cl(0.35 + 0.9 * (r - 1.0) - 0.35 * y)), vein[q], 0.0 * vv)); o = o.map((v, q) => lp(v, s[q] * 0.42 * (1 - 0.55 * sm((r - 1.02) / 0.34)), w)); } }
  for (let q = 0; q < 3; q++) D[k * 4 + q] = 255 * Math.pow(cl(o[q]), 1 / 2.2); D[k * 4 + 3] = 255;
}
g.putImageData(im, 0, 0); fs.writeFileSync(path.join(here, 'iris.jpg'), c.toBuffer('image/jpeg', 90)); console.log('iris.jpg', N, fs.statSync(path.join(here, 'iris.jpg')).size);
