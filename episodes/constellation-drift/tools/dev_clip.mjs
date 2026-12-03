// 80 별자리는 수만 년 뒤 어떻게 변할까 — 실제 장면 함수로 한 구간만 영상(무음, 빛 지도 없음)이나 정지화면으로 쓰는 개발 도구.(타임라인이 아직 없으면 --timeline outputs/constellation-drift/fixture/timeline.json)
//   node episodes/constellation-drift/tools/dev_clip.mjs --from 0 --to 4 [--out outputs/constellation-drift/dev/clip_0-4.mp4]
//   node episodes/constellation-drift/tools/dev_clip.mjs --stills 0,0.5,1,74.2 [--out DIR]          # 임의 시각의 정지화면(JPG + 묶음 + 빛 지도 묶음)
//   node episodes/constellation-drift/tools/dev_clip.mjs --every 2 [--from A --to B] [--onlyA] [--out DIR]   # N초 간격 전체(또는 구간) 묶음
//   [--timeline F] [--sound F] [--scenes F] [--safe]
// 프레임 순서는 render.mjs 의 frame 과 같다: film 바탕 → 장면(await) → overlays → 자막 → 질감 층(filmLook).
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = process.env.SCISHORT_ROOT || path.resolve(HERE, '../..');
const OUTD = path.join(ROOT, 'outputs/constellation-drift/dev');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const ep = await import(pathToFileURL(path.resolve(arg('--scenes', path.join(HERE, 'scenes.mjs')))));
const REAL = path.join(ROOT, 'outputs/constellation-drift/narration/timeline.json'), FIX = path.join(ROOT, 'outputs/constellation-drift/fixture/timeline.json');
const tlFile = path.resolve(arg('--timeline', fs.existsSync(REAL) ? REAL : FIX));
if (tlFile === FIX) console.warn('[dev_clip] 실제 타임라인이 없어 가짜 타임라인(fixture)을 씁니다 — 시각은 실제와 다릅니다');
const tl = kit.loadTimeline(tlFile);
const soundFile = path.resolve(arg('--sound', path.join(HERE, 'sound.json')));
const sound = fs.existsSync(soundFile) ? JSON.parse(fs.readFileSync(soundFile, 'utf8')) : {events: []};
const events = tl.events([...(sound.events || []), ...(ep.events || [])]);
const theme = kit.resolveTheme(ep.theme), stage = kit.createStage({theme});
const film = theme.name === 'film', useLook = film && ep.look !== false;
const lookOpt = kit.loadLook(ep.look && typeof ep.look === 'object' ? ep.look : {});   // render.mjs 와 같다
const from = Math.max(0, +arg('--from', 0)), to = Math.min(tl.duration, +arg('--to', argv.includes('--every') ? tl.duration : from + 4));
const SCENES_A = new Set(['hook', 'origin', 'axis', 'future', 'close']);

async function frame(t) {
  const scene = tl.sceneAt(t), ctx = {tl, events, theme, scene, local: scene.local, kit, look: lookOpt};
  (ep.background || (film ? s => kit.filmBackground(s, lookOpt) : (s, tt) => kit.background(s, tt)))(stage, t, ctx);
  stage.ctx.save(); await ep.scenes[scene.id](stage, t, scene.p, ctx); stage.ctx.restore();
  ep.overlays?.(stage, t, ctx);
  kit.drawCaptions(stage, tl, t, {...(ep.captionLayout?.default || {}), ...(ep.captionLayout?.[scene.id] || {})});
  if (useLook) kit.filmLook(stage, t, lookOpt);
  if (argv.includes('--safe')) stage.drawSafeZones();
}
try {
  let times = null, dir = null;
  if (arg('--stills')) {
    times = arg('--stills').split(',').map(Number);
    dir = path.resolve(arg('--out', path.join(OUTD, 'pick')));
  } else if (arg('--every')) {
    const dt = +arg('--every'); times = [];
    for (let t = from; t <= to + 1e-9; t += dt) times.push(Math.min(tl.duration - 0.01, +t.toFixed(3)));
    if (argv.includes('--onlyA')) times = times.filter(t => SCENES_A.has(tl.sceneAt(t).id));
    dir = path.resolve(arg('--out', path.join(OUTD, `every${dt}`)));
  }
  if (times) {
    const items = times.map(t => ({t, label: tl.sceneAt(t).id}));
    await kit.renderStills({stage, times: items, frame, outDir: dir, prefix: 'pick', cols: Math.min(6, items.length)});
    console.log(`[dev_clip] 정지화면 ${items.length}장 → ${path.relative(ROOT, dir)}`);
  } else {
    if (!(to > from)) throw new Error(`--to(${to}) 가 --from(${from}) 보다 커야 합니다`);
    const out = path.resolve(arg('--out', path.join(OUTD, `clip_${from}-${to}.mp4`)));
    await kit.renderVideo({stage, duration: to - from, start: from, frame, out, gain: false, preset: 'veryfast', ...(useLook ? {crf: 20} : {})});
    console.log(`[dev_clip] ${from}–${to}초 → ${path.relative(ROOT, out)}`);
  }
} finally { await ep.close?.(); }
