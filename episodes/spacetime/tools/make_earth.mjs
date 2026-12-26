// 지구 겉면 그림(earth.jpg, 정거원통도법)을 만든다. 해안선은 Natural Earth 1:50m(공개 저작물, npm world-atlas@2.0.2),
// 땅·바다·구름의 색은 위도와 잡음으로 만든 설명용 그림이다(위성 사진 아님).
//   node episodes/spacetime/tools/make_earth.mjs land-50m.json topojson-client.js
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {createCanvas} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');
const topo = createRequire(import.meta.url)(path.resolve(process.argv[3])), T = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const W = 2048, H = 1024, geo = topo.feature(T, T.objects.land), m = createCanvas(W, H), c = m.getContext('2d');
c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff';
for (const f of geo.features ?? [geo]) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
  // 날짜 변경선을 넘는 고리는 경도를 이어 붙여(±360) 세 벌로 그린다
  for (const off of [-360, 0, 360]) { c.beginPath(); for (const ring of poly) { let px = null, add = 0; ring.forEach(([x, y], i) => { if (px !== null) { if (x - px > 180) add -= 360; else if (x - px < -180) add += 360; } px = x; c[i ? 'lineTo' : 'moveTo']((x + add + off + 180) / 360 * W, (90 - y) / 180 * H); }); c.closePath(); } c.fill('evenodd'); }
}
const mask = c.getImageData(0, 0, W, H).data;
// 3차원 값 잡음(구 위에서 이어짐)
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), g = (a, b, d) => hash(i + a, j + b, k + d);
  return L(L(L(g(0, 0, 0), g(1, 0, 0), u), L(g(0, 1, 0), g(1, 1, 0), u), v), L(L(g(0, 0, 1), g(1, 0, 1), u), L(g(0, 1, 1), g(1, 1, 1), u), v), w); };
const fbm = (x, y, z, o = 5) => { let a = 0.5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); n += a; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.9; a *= 0.5; } return s / n; };
const S = (a, b, x) => sm(Math.max(0, Math.min(1, (x - a) / (b - a)))), mix = (p, q, t) => p.map((v, i) => L(v, q[i], t));
// 마른 땅: [위도, 경도, 위도 반폭, 경도 반폭]
const DRY = [[23, 8, 11, 30], [24, 46, 10, 13], [31, 62, 8, 12], [42, 98, 7, 20], [-25, 134, 9, 17], [-23, 19, 8, 7], [34, -111, 7, 9], [-22, -69, 9, 4], [-42, -69, 8, 4], [43, 62, 6, 14], [27, 71, 5, 5]];
const im = c.createImageData(W, H), d = im.data;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const lat = 90 - (y + 0.5) / H * 180, lon = (x + 0.5) / W * 360 - 180, a = lat * Math.PI / 180, b = lon * Math.PI / 180, X = Math.cos(a) * Math.cos(b), Y = Math.sin(a), Z = Math.cos(a) * Math.sin(b);
  const land = lat < -82 ? 1 : mask[(y * W + x) * 4] / 255, n = fbm(X * 4 + 11, Y * 4 + 5, Z * 4 + 9), n2 = fbm(X * 13 + 3, Y * 13 + 8, Z * 13 + 2, 4), la = Math.abs(lat);
  let sea = mix([18, 52, 96], [12, 34, 72], S(0.35, 0.65, n)); sea = mix(sea, [40, 74, 108], S(62, 78, la) * 0.6);
  let dry = 0; for (const [p, q, r, s] of DRY) dry = Math.max(dry, 1 - Math.hypot((lat - p) / r, (lon - q) / s)); dry = S(-0.02, 0.35, dry + (n2 - 0.5) * 0.5);
  let g = mix([54, 92, 44], [86, 112, 58], S(0.35, 0.65, n2)); g = mix(g, [98, 108, 66], S(35, 52, la) * 0.5); g = mix(g, [112, 110, 92], S(56, 70, la)); g = mix(g, [186, 156, 108], dry); g = g.map(v => v * (0.82 + 0.36 * n2));
  const ice = lat < -62 || (lat > 60 && lon > -58 && lon < -18 && lat < 84) ? 1 : S(72, 80, la); g = mix(g, [226, 232, 238], ice);
  let col = mix(sea, g, land); if (land < 0.5) col = mix(col, [214, 224, 232], S(78, 84, lat + (n - 0.5) * 14));
  // 구름: 위도 띠를 따라 길게 끌린 덩어리
  const w = fbm(X * 3 + 20, Y * 6 + 2, Z * 3 + 31, 3), cl = fbm(X * 5 + w * 2.6, Y * 9 + w * 1.6, Z * 5 + w * 2.2, 6), band = 0.5 + 0.09 * Math.cos(lat * Math.PI / 30);
  col = mix(col, [238, 241, 244], S(1.04 - band, 1.24 - band, cl) * 0.82);
  const o = (y * W + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
}
c.putImageData(im, 0, 0); fs.writeFileSync(path.join(here, 'earth.jpg'), m.toBuffer('image/jpeg', 88)); console.log('earth.jpg');
