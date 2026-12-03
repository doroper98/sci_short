// 79 뇌의 용량과 시냅스 — 3D 시냅스 시안(PLAN.md 7절). film 바탕 → 3D 층 → filmLook.
//   node episodes/brain-synapse/tools/look3d.mjs [--only 이름,…] [--clip] [--no-cache]
// → outputs/brain-synapse/look3d/<이름>.jpg, <이름>-lit.jpg(빛 지도), contact.jpg(묶음), --clip 이면 clip.mp4(8초, 30 fps)
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(HERE, '../..');
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const {open3d} = await import(pathToFileURL(path.join(HERE, 'three3d.mjs')));
const {drawLayer} = await import(pathToFileURL(path.join(HERE, 'layer3d.mjs')));
const {createCanvas} = (await import('node:module')).createRequire(path.join(ROOT, 'pipeline/render/package.json'))('@napi-rs/canvas');

const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const OUT = path.join(ROOT, 'outputs/brain-synapse/look3d');
fs.mkdirSync(OUT, {recursive: true});
const FIRES = [{t0: 0, slots: [1, 0]}];
const CAM = {
  wide: {target: [0, -60, 0], az: -18, el: 10, scale: 0.72, cx: 540, cy: 880},
  mid: {target: [20, 0, 0], az: -10, el: 9, scale: 1.5, cx: 540, cy: 860},
  zoom: {target: [40, 6, 0], az: -8, el: 8, scale: 3.2, cx: 540, cy: 820},
};
const shot = (name, cam, o = {}) => ({name, p: {cam, cut: 1, tau: -1, fires: FIRES, grow: 0, phase: 0, ...o}});
export const SHOTS = [
  shot('wide-whole', CAM.wide, {cut: 0}),
  shot('wide-cut', CAM.wide),
  shot('mid-rest', CAM.mid),
  shot('zoom-rest', CAM.zoom),
  ...[0.05, 0.20, 0.32, 0.45, 0.70, 1.40].map(t => shot('zoom-' + String(Math.round(t * 100)).padStart(3, '0'), CAM.zoom, {tau: t, phase: t * 4.7})),
  shot('mid-grow0', CAM.mid, {tau: 0.70, grow: 0}),
  shot('mid-grow1', CAM.mid, {tau: 0.70, grow: 1}),
];
const only = arg('--only') ? new Set(arg('--only').split(',')) : null;
const theme = kit.resolveTheme('film'), stage = kit.createStage({theme}), look = kit.loadLook({});
const R = await open3d({cache: !argv.includes('--no-cache')});
const timing = [];

async function compose(p) {
  const t0 = performance.now(), L = await R.frame(p), t1 = performance.now();
  kit.filmBackground(stage, look);
  drawLayer(stage, L);
  kit.filmLook(stage, (p.phase || 0), look);
  timing.push({frame: t1 - t0, compose: performance.now() - t1, cached: L.cached, ms: L.ms});
  return L;
}
async function litImage() {   // 빛 지도 확인: 어둡게 한 화면 + 빛 지도(밝은 곳 = HDR 판에서 밝아질 곳)
  const cv = createCanvas(stage.W, stage.H), c = cv.getContext('2d');
  c.drawImage(stage.canvas, 0, 0); c.fillStyle = 'rgba(0,0,0,0.78)'; c.fillRect(0, 0, stage.W, stage.H);
  if (stage.gain?.dirty) { c.globalCompositeOperation = 'lighter'; c.drawImage(stage.gain.canvas, 0, 0, stage.W, stage.H); }
  return cv.encode('jpeg', 88);
}
const thumbs = [];
for (const s of SHOTS) {
  if (only && !only.has(s.name)) continue;
  kit.clearGain(stage);
  await compose(s.p);
  fs.writeFileSync(path.join(OUT, s.name + '.jpg'), await stage.canvas.encode('jpeg', 90));
  fs.writeFileSync(path.join(OUT, s.name + '-lit.jpg'), await litImage());
  const th = createCanvas(270, 480); th.getContext('2d').drawImage(stage.canvas, 0, 0, 270, 480); thumbs.push({name: s.name, th});
  console.log(`[look3d] ${s.name}  ${timing.at(-1).frame.toFixed(0)} ms 3D${timing.at(-1).cached ? '(캐시)' : ''} + ${timing.at(-1).compose.toFixed(0)} ms 합성`);
}
if (thumbs.length > 1 && !only) {
  const cols = 6, pad = 10, cap = 30, rows = Math.ceil(thumbs.length / cols), sc = createCanvas(pad + cols * (270 + pad), pad + rows * (480 + cap + pad)), c = sc.getContext('2d');
  c.fillStyle = '#0b0d0f'; c.fillRect(0, 0, sc.width, sc.height);
  thumbs.forEach((t, k) => { const x = pad + (k % cols) * (270 + pad), y = pad + Math.floor(k / cols) * (480 + cap + pad); c.drawImage(t.th, x, y);
    c.fillStyle = '#ddd'; c.font = kit.fontString('body', 18, 500); c.textBaseline = 'top'; c.fillText(t.name, x + 2, y + 486); });
  fs.writeFileSync(path.join(OUT, 'contact.jpg'), await sc.encode('jpeg', 88));
}
if (argv.includes('--clip')) {
  const dur = 8, cam = CAM.zoom;
  const frame = async t => { const q = t / dur; await compose({cam: {...cam, az: -8 + 6 * q}, cut: 1, tau: -0.1 + 1.7 * q, fires: FIRES, grow: 0, phase: t}); };
  await kit.renderVideo({stage, duration: dur, frame, out: path.join(OUT, 'clip.mp4'), gain: false, preset: 'veryfast', crf: 20});
}
const miss = timing.filter(t => !t.cached && t.ms), hit = timing.filter(t => t.cached), avg = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
console.log(`[look3d] 캐시 없이 ${miss.length}장: 그리기+읽기 ${avg(miss, t => t.ms.render).toFixed(0)} ms, 전송 ${avg(miss, t => t.ms.post).toFixed(0)} ms, 풀기 ${avg(miss, t => t.ms.unpack).toFixed(0)} ms, 3D 합계 ${avg(miss, t => t.frame).toFixed(0)} ms, 합성 ${avg(miss, t => t.compose).toFixed(0)} ms`);
if (hit.length) console.log(`[look3d] 캐시 맞음 ${hit.length}장: 3D ${avg(hit, t => t.frame).toFixed(0)} ms, 합성 ${avg(hit, t => t.compose).toFixed(0)} ms`);
console.log(`[look3d] 브라우저 띄우기 ${R.stats.launch.toFixed(0)} ms, 캐시 쓰기 합계 ${R.stats.cacheWrite.toFixed(0)} ms`);
await R.close();
