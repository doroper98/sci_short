// 개발용: 첫 3.2초만 영상으로 그려 첫 순간 점검을 미리 잰다. node tools/fm_test.mjs OUT.mp4
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), root = path.resolve(here, '../..');
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs')));
const ep = await import(pathToFileURL(path.join(here, 'scenes.mjs')));
const tl = kit.loadTimeline(path.join(root, 'outputs/space-photo-color/narration/timeline.json'));
const sound = JSON.parse(fs.readFileSync(path.join(here, 'sound.json'), 'utf8'));
const events = tl.events([...(sound.events || []), ...(ep.events || [])]);
const theme = kit.resolveTheme(ep.theme), stage = kit.createStage({theme});
const lookOpt = kit.loadLook(ep.look && typeof ep.look === 'object' ? ep.look : {});
function frame(t) {
  const scene = tl.sceneAt(t), ctx = {tl, events, theme, scene, local: scene.local, kit};
  kit.filmBackground(stage, lookOpt);
  stage.ctx.save(); ep.scenes[scene.id](stage, t, scene.p, ctx); stage.ctx.restore();
  kit.drawCaptions(stage, tl, t, {});
  kit.filmLook(stage, t, lookOpt);
}
await kit.renderVideo({stage, duration: 3.2, frame, out: process.argv[2], crf: 20});
