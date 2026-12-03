// 80 — 작업자 B 의 장면(scenes_b.mjs: depth·motion)만 확인하는 개발 도구(무음). 장면 모음(scenes.mjs)이 없어도 돈다.
// 프레임 순서는 render.mjs 와 같다: film 바탕 → 장면 → 띠·머리글(kit.headList + titlesB) → 진행 막대 → 자막 → 질감 층(filmLook).
//   SCISHORT_ROOT=$PWD node episodes/constellation-drift/tools/dev_b.mjs --every 2 --scene depth        # 장면 전체 2초 간격 묶음
//   SCISHORT_ROOT=$PWD node episodes/constellation-drift/tools/dev_b.mjs --every 0.25 --from 34 --to 39 --name turn   # 짧은 간격
//   SCISHORT_ROOT=$PWD node episodes/constellation-drift/tools/dev_b.mjs --stills 40.1,45.5 --name pick        # 고른 시각
//   SCISHORT_ROOT=$PWD node episodes/constellation-drift/tools/dev_b.mjs --events --scene motion             # 소리 사건 시각(+0.15초)
//   SCISHORT_ROOT=$PWD node episodes/constellation-drift/tools/dev_b.mjs --from 33 --to 40                   # 짧은 클립(mp4)
//   [--timeline F] [--out DIR] [--safe]   (실제 타임라인이 없으면 outputs/constellation-drift/fixture/timeline.json)
// 결과: outputs/constellation-drift/dev_b/<이름>/ (JPG + contact-sheet.jpg + contact-sheet-hdr.jpg) 또는 <이름>.mp4
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = process.env.SCISHORT_ROOT || path.resolve(HERE, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const K = await import(pathToFileURL(path.join(HERE, 'kit.mjs')));
const SB = await import(pathToFileURL(path.join(HERE, 'scenes_b.mjs')));
const REAL = path.join(ROOT, 'outputs/constellation-drift/narration/timeline.json'), FIX = path.join(ROOT, 'outputs/constellation-drift/fixture/timeline.json');
const tlFile = path.resolve(arg('--timeline', fs.existsSync(REAL) ? REAL : FIX));
if (tlFile === FIX) console.warn('[dev_b] 실제 타임라인이 없어 가짜 타임라인(fixture)을 씁니다');
const tl = kit.loadTimeline(tlFile);
const theme = kit.resolveTheme('film'), stage = kit.createStage({theme});
const lookOpt = kit.loadLook({background: {cx: 0.5, cy: 0.36}});   // scenes.mjs 의 look 과 같게
const OUT = path.resolve(arg('--out', path.join(ROOT, 'outputs/constellation-drift/dev_b')));
const titles = SB.titlesB(tl);

async function frame(t) {
  const scene = tl.sceneAt(t), ctx = {tl, events: [], theme, scene, local: scene.local, kit, look: lookOpt};
  kit.filmBackground(stage, lookOpt);
  const fn = SB.scenesB[scene.id];
  stage.ctx.save();
  if (fn) await fn(stage, t, scene.p, ctx);
  else stage.text(`(${scene.id} — 작업자 A 의 장면, 이 도구는 그리지 않음)`, 540, 900, {size: 30, color: '#777', align: 'center'});
  stage.ctx.restore();
  K.captionBand(stage.ctx); K.topBand(stage.ctx); K.unlitRect(stage, 0, 1236, 1080, 684, 1); K.unlitRect(stage, 0, 0, 1080, 112, 1);
  if (titles[scene.id]) K.headList(stage, t, titles[scene.id], K.smooth(scene.p / 0.04) * K.fadeOut(t, scene.end - 0.3, 0.28));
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
  else { let last = -9; for (const e of SB.soundsB(tl).sort((a, b) => a.at - b.at)) if (e.at >= range[0] && e.at < range[1] && e.at - last > 0.6) { times.push({t: e.at + 0.15, label: e.id}); last = e.at; } }
  const dir = path.join(OUT, name || (sceneId ? `${sceneId}-${argv.includes('--events') ? 'events' : 'every'}` : 'pick'));
  fs.rmSync(dir, {recursive: true, force: true});
  await kit.renderStills({stage, times, frame, outDir: dir, cols: Math.min(6, times.length)});
  console.log(`[dev_b] 정지화면 ${times.length}장 → ${path.relative(ROOT, dir)}`);
} else {
  const out = path.join(OUT, `${name || `clip_${range[0]}-${range[1]}`}.mp4`);
  fs.mkdirSync(OUT, {recursive: true});
  await kit.renderVideo({stage, duration: range[1] - range[0], start: range[0], frame, out, gain: false, preset: 'veryfast', crf: 20});
  console.log(`[dev_b] ${range[0]}–${range[1]}초 → ${path.relative(ROOT, out)}`);
}
process.exit(0);
