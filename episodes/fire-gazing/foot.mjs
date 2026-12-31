// 미리 계산한 불 영상(outputs/fire-gazing/foot/<clip>/NNNNN.png, 빛 지도 mNNNNN.png)을 한 장씩 얹는다.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {createCanvas, loadImage} = createRequire(new URL('../../pipeline/render/index.mjs', import.meta.url))('@napi-rs/canvas');
import {ensureGain} from '../../pipeline/render/index.mjs';
const ROOT = process.env.SCISHORT_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const DIR = process.env.FOOT_DIR || path.join(ROOT, 'outputs/fire-gazing/foot');
const lists = new Map(), cache = new Map();
function list(clip) {
  if (!lists.has(clip)) { const d = path.join(DIR, clip); lists.set(clip, fs.existsSync(d) ? fs.readdirSync(d).filter(f => /^\d+\.png$/.test(f)).map(f => parseInt(f)).sort((a, b) => a - b) : []); }
  return lists.get(clip);
}
const pick = (clip, n) => { const L = list(clip); if (!L.length) return null; const w = Math.max(L[0], Math.min(L[L.length - 1], Math.round(n))), i = w - L[0]; return String(L[i] === w ? w : L.reduce((p, v) => (Math.abs(v - w) < Math.abs(p - w) ? v : p))).padStart(5, '0'); };
/** 그리기 전에 그 프레임의 그림을 읽어 둔다(디코딩이 비동기라 그리는 함수 안에서는 할 수 없다). need = [[clip, n], …] */
export async function prepare(need) {
  for (const [clip, n] of need) {
    const name = pick(clip, n); if (!name) continue;
    for (const f of [path.join(DIR, clip, name + '.png'), path.join(DIR, clip, 'm' + name + '.png')]) if (!cache.has(f) && fs.existsSync(f)) { if (cache.size > 11) cache.delete(cache.keys().next().value); cache.set(f, await loadImage(fs.readFileSync(f))); }
  }
}
/** n 번 프레임(불 시각 × fps)을 (x, y) 에 배율 k 로. o: {alpha, gain, src: [sx, sy, sw, sh], dst: [x, y, w, h]} */
export function foot(stage, clip, n, o = {}) {
  const a = o.alpha ?? 1, name = pick(clip, n); if (!name || a <= 0.004) return false;
  const im = cache.get(path.join(DIR, clip, name + '.png')); if (!im) throw new Error(`불 영상을 먼저 읽지 않았다: ${clip} ${name}`);
  const s = o.src || [0, 0, im.width, im.height], d = o.dst || [0, 0, 1080, 1080 * s[3] / s[2]], c = stage.ctx;
  c.save(); c.globalAlpha *= a; c.drawImage(im, ...s, ...d); c.restore();
  const mf = path.join(DIR, clip, 'm' + name + '.png'), g = o.gain ?? 1;
  if (g > 0 && cache.has(mf)) {
    const m = cache.get(mf), G = ensureGain(stage), k = m.width / im.width, gc = G.ctx, t = c.getTransform();
    gc.save(); gc.setTransform(G.scale, 0, 0, G.scale, 0, 0); gc.transform(t.a, t.b, t.c, t.d, t.e, t.f); gc.globalAlpha = Math.min(1, a * g);
    gc.drawImage(m, s[0] * k, s[1] * k, s[2] * k, s[3] * k, ...d); gc.restore(); G.dirty = true;
  }
  return true;
}
const layers = new Map();
/** 가려 쓸 별도 캔버스 */
export function layer(name, w = 1080, h = 1920) { if (!layers.has(name)) layers.set(name, createCanvas(w, h)); const v = layers.get(name), c = v.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); return v; }
