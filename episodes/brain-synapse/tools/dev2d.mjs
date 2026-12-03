// 79 — 2D 장면(scenes2d.mjs)만 확인하는 개발 도구(무음). 장면 모음(scenes.mjs)이 없어도 돈다.
// 프레임 순서는 render.mjs 와 같다: film 바탕 → 장면(await) → 띠·머리글(kit.headList + titles2d) → 자막 → 질감 층(filmLook).
//   SCISHORT_ROOT=$PWD node episodes/brain-synapse/tools/dev2d.mjs --every 2 --scene origin          # 장면 전체 2초 간격 묶음
//   SCISHORT_ROOT=$PWD node episodes/brain-synapse/tools/dev2d.mjs --stills 20.1,22.5 --name pick    # 고른 시각
//   SCISHORT_ROOT=$PWD node episodes/brain-synapse/tools/dev2d.mjs --events --scene capacity         # 사건 시각(+0.15초)
//   SCISHORT_ROOT=$PWD node episodes/brain-synapse/tools/dev2d.mjs --from 30 --to 36                 # 짧은 클립(mp4)
//   [--timeline F] [--out DIR] [--safe]
// 결과: outputs/brain-synapse/dev2d/<이름>/ (JPG + contact-sheet.jpg) 또는 <이름>.mp4
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = process.env.SCISHORT_ROOT || path.resolve(HERE, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const K = await import(pathToFileURL(path.join(HERE, 'kit.mjs')));
const S2 = await import(pathToFileURL(path.join(HERE, 'scenes2d.mjs')));
const tl = kit.loadTimeline(path.resolve(arg('--timeline', path.join(ROOT, 'outputs/brain-synapse/narration/timeline.json'))));
const theme = kit.resolveTheme('film'), stage = kit.createStage({theme});
const lookOpt = kit.loadLook({background: {cx: 0.5, cy: 0.42}});
const OUT = path.resolve(arg('--out', path.join(ROOT, 'outputs/brain-synapse/dev2d')));
const titles = S2.titles2d(tl), events = tl.events([]);

async function frame(t) {
  const scene = tl.sceneAt(t), ctx = {tl, events, theme, scene, local: scene.local, kit, look: lookOpt};
  kit.filmBackground(stage, lookOpt);
  const fn = S2.scenes2d[scene.id];
  stage.ctx.save();
  if (fn) await fn(stage, t, scene.p, ctx);
  else stage.text(`(${scene.id} — 3D 장면, 이 도구는 그리지 않음)`, 540, 900, {size: 30, color: '#777', align: 'center'});
  stage.ctx.restore();
  K.topBand(stage.ctx); K.captionBand(stage.ctx);
  if (titles[scene.id]) K.headList(stage, t, titles[scene.id]);
  K.progressBar(stage, t, tl.duration);
  kit.drawCaptions(stage, tl, t, {});
  kit.filmLook(stage, t, lookOpt);
  if (argv.includes('--safe')) stage.drawSafeZones();
}

const sceneId = arg('--scene', null), name = arg('--name', null);
const range = sceneId ? [tl.scene(sceneId).start, tl.scene(sceneId).end] : [+arg('--from', 0), +arg('--to', 4)];
if (arg('--stills') || argv.includes('--every') || argv.includes('--events')) {
  let times = [];
  if (arg('--stills')) times = arg('--stills').split(',').map(Number).map(t => ({t, label: `${tl.sceneAt(t).id}-${t.toFixed(2)}`}));
  else if (argv.includes('--every')) { const step = +arg('--every', 2); for (let t = range[0] + 0.05; t < range[1]; t += step) times.push({t, label: `${tl.sceneAt(t).id}-${t.toFixed(2)}`}); }
  else { let last = -9; for (const e of S2.sounds2d(tl).sort((a, b) => a.at - b.at)) if (e.at >= range[0] && e.at < range[1] && e.at - last > 0.6) { times.push({t: e.at + 0.15, label: e.id}); last = e.at; } }
  const dir = path.join(OUT, name || (sceneId ? `${sceneId}-${argv.includes('--events') ? 'events' : 'every'}` : 'pick'));
  fs.rmSync(dir, {recursive: true, force: true});
  await kit.renderStills({stage, times, frame, outDir: dir, cols: Math.min(5, times.length)});
  console.log(`[dev2d] 정지화면 ${times.length}장 → ${path.relative(ROOT, dir)}`);
} else {
  const out = path.join(OUT, `${name || `clip_${range[0]}-${range[1]}`}.mp4`);
  fs.mkdirSync(OUT, {recursive: true});
  await kit.renderVideo({stage, duration: range[1] - range[0], start: range[0], frame, out, gain: false, preset: 'veryfast', crf: 20});
  console.log(`[dev2d] ${range[0]}–${range[1]}초 → ${path.relative(ROOT, out)}`);
}
const S3 = await import(pathToFileURL(path.join(HERE, 'scenes3d.mjs'))).catch(() => null);
await S3?.close?.();
process.exit(0);
