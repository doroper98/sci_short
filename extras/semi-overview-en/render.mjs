// node extras/semi-overview-en/render.mjs --stills t1 t2 … | --video [--out DIR]
import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs')));
const ep = await import(pathToFileURL(path.join(here, 'scenes.mjs')));
const i = process.argv.indexOf('--out'), out = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(root, 'outputs', 'semi-overview-en');
const stage = kit.createStage({theme: kit.resolveTheme('film')});
const look = kit.loadLook({background: {cx: 0.5, cy: 0.45}});
const frame = t => ep.frame(stage, t, look);
console.log(`duration ${ep.DURATION.toFixed(2)} s`);
if (process.argv.includes('--video')) {
  await kit.renderVideo({stage, duration: ep.DURATION, frame, out: path.join(out, 'semi-overview-en.mp4'), crf: 20, gain: false});
} else {
  const ts = process.argv.slice(process.argv.indexOf('--stills') + 1).filter(x => /^[0-9.]+$/.test(x)).map(Number);
  const times = ts.length ? ts : ep.STEPS.map(s => s.start + s.dur * 0.82);
  await kit.renderStills({stage, times: times.map(t => ({t, label: 't' + t.toFixed(1)})), frame, outDir: path.join(out, 'stills')});
}
