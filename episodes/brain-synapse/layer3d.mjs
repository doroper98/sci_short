// 79 뇌의 용량과 시냅스 — 3D 층을 스테이지에 합성한다. PLAN.md 6.2절.
//   import {drawLayer} from './layer3d.mjs';
//   drawLayer(stage, L, {alpha: 1});   // L = three3d.mjs 의 frame() 결과
// 색 층은 화면 좌표 그대로(변환 무시) stage.ctx 에 얹는다(현재 globalAlpha × alpha).
// 빛 지도: 3D 물체가 덮은 곳은 그 물체의 빛 값으로 바꾸고(밑에 있던 lit() 은 가려진다), 빈 곳은 그대로 둔다 — filmLook 번짐과 HDR 판이 읽는다.
import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas} = createRequire(path.join(HERE, '../../pipeline/render/package.json'))('@napi-rs/canvas');   // 툴킷과 같은 모듈
const {ensureGain} = await import(new URL('../../pipeline/render/hdr.mjs', import.meta.url));

let C = null, Mk = null;
export function drawLayer(stage, L, {alpha = 1, gain = true} = {}) {
  if (!L || alpha <= 0) return;
  const W = 1080, H = 1920, MW = 540, MH = 960;
  if (!C) { const cv = createCanvas(W, H), c = cv.getContext('2d'); C = {cv, c, img: c.createImageData(W, H)}; }
  C.img.data.set(L.color); C.c.putImageData(C.img, 0, 0);
  const ctx = stage.ctx;
  ctx.save(); ctx.setTransform(stage.W / W, 0, 0, stage.H / H, 0, 0); ctx.globalAlpha *= alpha; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(C.cv, 0, 0); ctx.restore();
  if (!gain) return;
  // 빛 지도: rgb = 빛 값, a = 그 자리의 물체 덮임(색 층 2×2 알파의 평균)
  if (!Mk) { const cv = createCanvas(MW, MH), c = cv.getContext('2d'); Mk = {cv, c, img: c.createImageData(MW, MH)}; }
  const d = Mk.img.data, col = L.color, m = L.mask;
  let any = false;
  for (let y = 0, i = 0; y < MH; y++) {
    const r0 = (2 * y) * W * 4, r1 = r0 + W * 4;
    for (let x = 0; x < MW; x++, i++) {
      const o = x * 8, a = (col[r0 + o + 3] + col[r0 + o + 7] + col[r1 + o + 3] + col[r1 + o + 7]) >> 2, v = m[i], k = i * 4;
      d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = a;
      if (v) any = true;
    }
  }
  Mk.c.putImageData(Mk.img, 0, 0);
  const g = ensureGain(stage), gc = g.ctx;
  gc.save(); gc.setTransform(1, 0, 0, 1, 0, 0); gc.globalAlpha = Math.max(0, Math.min(1, ctx.globalAlpha * alpha)); gc.globalCompositeOperation = 'source-over';
  gc.drawImage(Mk.cv, 0, 0, g.w, g.h); gc.restore();
  if (any) g.dirty = true;
}
