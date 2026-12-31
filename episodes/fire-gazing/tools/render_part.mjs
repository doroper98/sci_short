// 개발용: 영상의 한 구간(프레임 a 부터 n 장)만 렌더한다 — 3D 소프트웨어 렌더가 느려(약 0.6 fps) 네 구간을 나란히 돌려 이어 붙인다.
//   node episodes/fire-gazing/tools/render_part.mjs --a 0 --n 1117 --out outputs/fire-gazing/parts/p0 [--timeline F]
// 그림은 render.mjs 의 frame() 과 같다(같은 scenes.mjs·질감 층·자막·crf 22). 이어 붙이기는 tools/join_parts.sh.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), slug = path.basename(here);
const root = process.env.SCISHORT_ROOT || path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs')));
const ep = await import(pathToFileURL(path.join(here, 'scenes.mjs')));
const tl = kit.loadTimeline(path.resolve(arg('--timeline', path.join(root, 'outputs', slug, 'narration/timeline.json'))));
const sound = JSON.parse(fs.readFileSync(path.join(here, 'sound.json'), 'utf8'));
const events = tl.events([...(sound.events || []), ...(ep.events || [])]);
const theme = kit.resolveTheme(ep.theme), stage = kit.createStage({theme});
const lookOpt = kit.loadLook(ep.look && typeof ep.look === 'object' ? ep.look : {});
async function frame(t) {
  await ep.prepare?.(tl, t);
  const scene = tl.sceneAt(t), ctx = {tl, events, theme, scene, local: scene.local, kit};
  kit.filmBackground(stage, lookOpt);
  stage.ctx.save(); ep.scenes[scene.id](stage, t, scene.p, ctx); stage.ctx.restore();
  ep.overlays?.(stage, t, ctx);
  kit.drawCaptions(stage, tl, t, {...(ep.captionLayout?.default || {}), ...(ep.captionLayout?.[scene.id] || {})});
  kit.filmLook(stage, t, lookOpt);
}
const fps = stage.FPS, total = Math.round(tl.duration * fps), a = +arg('--a', 0), n = Math.min(+arg('--n', total), total - a);
const out = path.resolve(arg('--out', path.join(root, 'outputs', slug, 'parts', 'p0')));
fs.mkdirSync(out, {recursive: true});
await kit.renderVideo({stage, duration: n / fps, start: a / fps, frame, out: path.join(out, 'visual.mp4'), crf: +arg('--crf', 22), preset: arg('--preset', 'medium')});
fs.writeFileSync(path.join(out, 'part.json'), JSON.stringify({a, n, fps, total}) + '\n');
