// 개발용: 지정한 시각의 정지화면만 뽑는다. node episodes/towed-array-sonar-remake/tools/still.mjs OUTDIR t1 t2 …
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), root = path.resolve(here, '../..');
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs')));
const ep = await import(pathToFileURL(path.join(here, 'scenes.mjs')));
const tl = kit.loadTimeline(process.env.TL || path.join(root, 'outputs/towed-array-sonar-remake/narration/timeline.json'));
const sf = path.join(here, 'sound.json'), sound = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {events: []};
const events = tl.events([...(sound.events || []), ...(ep.events || [])]);
const theme = kit.resolveTheme(ep.theme), stage = kit.createStage({theme});
const lookOpt = kit.loadLook(ep.look && typeof ep.look === 'object' ? ep.look : {});
const [outDir, ...ts] = process.argv.slice(2);
const safe = process.env.SAFE === '1';
async function frame(t) {
  const scene = tl.sceneAt(t), ctx = {tl, events, theme, scene, local: scene.local, kit};
  kit.filmBackground(stage, lookOpt);
  stage.ctx.save(); await ep.scenes[scene.id](stage, t, scene.p, ctx); stage.ctx.restore();
  kit.drawCaptions(stage, tl, t, {});
  kit.filmLook(stage, t, lookOpt);
  if (safe) { stage.drawSafeZones(); const c = stage.ctx; c.strokeStyle = '#ff00ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 280); c.lineTo(1080, 280); c.moveTo(0, 1240); c.lineTo(1080, 1240); c.stroke(); }
}
await kit.renderStills({stage, times: ts.map(Number).map(t => ({t, label: 't' + t})), frame, outDir});
