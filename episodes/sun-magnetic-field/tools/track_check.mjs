// 결(쌀알무늬)과 자기력선이 같은 빠르기로 움직이는지, 그려진 화소에서 잰다.
//   node episodes/sun-magnetic-field/tools/track_check.mjs [--timeline F]
// 선을 뺀 화면을 한 프레임 간격으로 그려 위도 줄의 밝기를 펼치고, 두 줄이 가장 잘 맞는 경도 밀림(결)을 선·표시가 실제로 옮겨 간 각(모형)과 견준다.
import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), root = path.resolve(here, '../..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs'))), W = await import('../world3d.mjs'), M = await import('../model.mjs'), ep = await import('../scenes.mjs');
const tl = kit.loadTimeline(path.resolve(arg('--timeline', path.join(root, 'outputs/sun-magnetic-field/narration/timeline.json')))), stage = kit.createStage({theme: kit.resolveTheme(ep.theme)}), D = Math.PI / 180, dt = 1 / 30;
W.DBG.noLines = true; const LOOK = kit.loadLook(ep.look ?? {});
const N = 720, span = 84;                                           // 카메라 앞 ±42도
function rows(t, r, las) { const sc = tl.sceneAt(t); kit.filmBackground(stage, LOOK); stage.ctx.save(); W.CLOCK.adv = null; ep.scenes[sc.id](stage, t, sc.p, {tl, events: [], scene: sc, local: sc.local, kit}); stage.ctx.restore();
  const img = stage.ctx.getImageData(0, 0, 1080, 1920).data, adv = W.CLOCK.adv;
  return {adv, v: las.map(la => { const a = new Float64Array(N); for (let i = 0; i < N; i++) { const lo = yaw0 + (i / (N - 1) - 0.5) * span * D, [x, y] = W.project(W.onSun(la * D, lo, W.RS * r)), k = (Math.round(y) * 1080 + Math.round(x)) * 4; a[i] = Math.log(20 + img[k] + img[k + 1] + img[k + 2]); } const w = 110, o = new Float64Array(N); for (let i = 0; i < N; i++) { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(N - 1, i + w); j++) { s += a[j]; n++; } o[i] = a[i] - s / n; } return o; })}; }
let yaw0 = 0;
const shiftOf = (a, b) => { let best = -9, bs = 0; for (let s = -170; s <= 170; s++) { let c = 0, x = 0, y = 0; for (let i = Math.max(0, -s); i < Math.min(N, N - s); i++) { c += a[i] * b[i + s]; x += a[i] * a[i]; y += b[i + s] * b[i + s]; } c /= Math.sqrt(x * y); if (c > best) { best = c; bs = s; } } return [bs * span / (N - 1), best]; };
const R0 = W.RL * 0.995;
for (const [name, id, r, ts, las] of [["훅(겉면 닫힐 때)", "hook", 1, [0.1, 0.11], [5, 30]], ["훅(속)", "hook", R0, [0.02, 0.05, 0.5, 0.7, 0.85], [5, 30, 60]], ["자전(겉면)", "spin", 1, [0.35, 0.45, 0.72, 0.8, 0.88, 0.94], [5, 30, 60]], ["감김(속)", "wind", R0, [0.45, 0.55, 0.65, 0.75, 0.85], [5, 30, 60]], ["다시 감김(속)", "cycle", R0, [0.08, 0.13, 0.18, 0.21], [5, 30, 60]], ["깊이(속)", "depth", 0.70 * 0.995, [0.1, 0.25, 0.4], [5, 30, 60]], ["맺음(속)", "close", R0, [0.08, 0.14, 0.2], [5, 30, 60]]]) { const s = tl.scenes.find(x => x.id === id), E = las.map(() => []);
  for (const q of ts) { const t = s.start + q * (s.end - s.start), A = rows(t, r, las), B = rows(t + dt, r, las), x = A.adv, y = B.adv; las.forEach((la, i) => { const want = ((y.rigid - x.rigid) + M.shear(la * D, y.T - x.T)) / D, [got, c] = shiftOf(A.v[i], B.v[i]); E[i].push(`${want.toFixed(2)}/${got.toFixed(2)}(${c.toFixed(2)})`); }); }
  las.forEach((la, i) => console.log(`${name} 위도 ${la}도  선/결 밀림(도, 한 프레임): ${E[i].join('  ')}`)); }
