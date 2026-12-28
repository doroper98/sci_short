// 개발용: 글 없이 모형만. node tools/shot.mjs OUT.png '{"pose":{…},"view":{…}|"from":[pos,target]}' [bg=film|white]
import path from 'node:path'; import fs from 'node:fs'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), kit = await import(pathToFileURL(path.resolve(here, '../../pipeline/render/index.mjs')));
const W = await import(pathToFileURL(path.join(here, 'world3d.mjs')));
const jobs = JSON.parse(process.argv[2]), stage = kit.createStage({theme: kit.resolveTheme('film')});
for (const j of jobs) { const c = stage.ctx; if (j.bg === 'white') { const g = c.createRadialGradient(540, 800, 100, 540, 900, 1300); g.addColorStop(0, '#F7F8F9'); g.addColorStop(1, '#D9DCDF'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920); } else kit.filmBackground(stage, kit.loadLook({}));
  W.pose(j.pose || {}); if (j.from) W.lookFrom(...j.from); else { const v = {...j.view}; v.target = W.V(...(v.target || [0, 0, 0])); W.view(v); } const t0 = Date.now(); W.draw(stage, j.o || {}); fs.writeFileSync(j.out, stage.canvas.toBuffer('image/jpeg', 92)); console.log(j.out, Date.now() - t0, 'ms'); }
