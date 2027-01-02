// 여러 조각을 한꺼번에 렌더해 잇는다(결과는 run.sh render 와 같은 파일: visual.mp4 · gain.mp4 · gain.json · layout.json).
//   node episodes/towed-array-sonar-remake/tools/render_parallel.mjs [--jobs 4] [--sec 6] [--only 0,3]
// 조각은 outputs/towed-array-sonar-remake/segs/ 에 남아, 끊겨도 이어서 한다. 장면을 고쳤으면 그 조각 파일을 지우고 다시 돌린다(--only 로 고른 조각만).
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url'; import {spawn, spawnSync} from 'node:child_process';
const me = fileURLToPath(import.meta.url), ep = path.resolve(path.dirname(me), '..'), root = path.resolve(ep, '../..'), out = path.join(root, 'outputs', path.basename(ep)), dir = path.join(out, 'segs');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, SEC = +arg('--sec', 6), JOBS = +arg('--jobs', 4);
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs'))), tl = kit.loadTimeline(path.join(out, 'narration/timeline.json')), FPS = 30, total = Math.round(tl.duration * FPS), per = SEC * FPS, n = Math.ceil(total / per);
const name = k => path.join(dir, String(k).padStart(3, '0')), mine = arg('--seg', null);
if (mine !== null) {
  const k = +mine, a = k * per, len = Math.min(per, total - a), e = await import(pathToFileURL(path.join(ep, 'scenes.mjs'))), theme = kit.resolveTheme(e.theme), stage = kit.createStage({theme}), look = kit.loadLook(e.look);
  const frame = async t => { const scene = tl.sceneAt(t); kit.filmBackground(stage, look); stage.ctx.save(); await e.scenes[scene.id](stage, t, scene.p, {tl, scene, theme, kit, events: [], local: scene.local}); stage.ctx.restore(); kit.drawCaptions(stage, tl, t, {}); kit.filmLook(stage, t, look); };
  const d = name(k); fs.mkdirSync(d, {recursive: true}); await kit.renderVideo({stage, duration: len / FPS, start: a / FPS, frame, out: path.join(d, 'visual.mp4'), crf: 22, threads: 1, onProgress: () => {}}); fs.writeFileSync(path.join(d, 'done'), String(len)); process.exit(0);
}
fs.mkdirSync(dir, {recursive: true}); const only = arg('--only', null)?.split(',').map(Number), todo = Array.from({length: n}, (_, k) => k).filter(k => (!only || only.includes(k)) && !fs.existsSync(path.join(name(k), 'done'))); let left = todo.length; console.log(`조각 ${n}개 가운데 ${left}개`);
await Promise.all(Array.from({length: JOBS}, async () => { while (todo.length) { const k = todo.shift(), t0 = Date.now(); const code = await new Promise(r => spawn(process.execPath, [me, '--seg', String(k), '--sec', String(SEC)], {stdio: ['ignore', 'ignore', 'inherit']}).on('close', r)); if (code) { console.error(`조각 ${k} 실패(${code})`); process.exitCode = 1; } else console.log(`조각 ${k} ${((Date.now() - t0) / 1000).toFixed(0)}초, 남은 ${--left}`); } }));
if (only || process.exitCode) process.exit();
for (const f of ['visual.mp4', 'gain.mp4']) { const l = path.join(dir, f + '.txt'); fs.writeFileSync(l, Array.from({length: n}, (_, k) => `file '${path.join(name(k), f)}'`).join('\n')); const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', l, '-c', 'copy', '-movflags', '+faststart', path.join(out, f)], {stdio: 'inherit'}); if (r.status) process.exit(r.status); }
const J = (k, f) => JSON.parse(fs.readFileSync(path.join(name(k), f), 'utf8')), g = Array.from({length: n}, (_, k) => J(k, 'gain.json')); fs.writeFileSync(path.join(out, 'gain.json'), JSON.stringify({...g[0], frames: total, lit_frames: g.reduce((s, x) => s + x.lit_frames, 0)}, null, 1) + '\n');
const hits = new Map(); let base; for (let k = 0; k < n; k++) { const L = J(k, 'layout.json'); base ??= L; for (const h of L.top_zone_text) { const o = hits.get(h.text); if (!o) hits.set(h.text, {...h}); else { o.frames += h.frames; o.top = Math.min(o.top, h.top); o.seconds = +(o.frames / FPS).toFixed(2); } } } fs.writeFileSync(path.join(out, 'layout.json'), JSON.stringify({...base, frames: total, top_zone_text: [...hits.values()]}, null, 1) + '\n');
console.log('visual.mp4', total, '프레임');
