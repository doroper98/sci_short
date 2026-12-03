// 79 뇌의 용량과 시냅스 — 3D 프레임을 미리 구워 캐시(outputs/brain-synapse/cache3d)에 넣는다. PLAN.md 6절.
// 완성 렌더(render.mjs) 전에 돌리면 렌더는 캐시만 읽는다(프레임당 수십 ms).
//   node episodes/brain-synapse/tools/bake3d.mjs <인자목록.json> [--procs N] [--cache DIR]
//   node episodes/brain-synapse/tools/bake3d.mjs --plan [--timeline F] [--from A --to B] [--procs N]   # plan.mjs 의 at() 을 30 fps 로 훑어(render 와 같은 인자) 굽는다
// 인자목록.json = [p, p, …] 또는 {"frames": [p, …]} — p 는 three3d.mjs frame() 의 인자 그대로(scenes.mjs 가 프레임마다 만들 인자).
// 이미 캐시에 있는 것은 건너뛰고, 나머지를 N 개 프로세스(각자 헤드리스 크롬 하나)로 나눠 굽는다. 같은 인자는 한 번만 굽는다.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {spawn} from 'node:child_process'; import {fileURLToPath, pathToFileURL} from 'node:url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(HERE, '../..');
const {open3d, cacheKey, roundArgs, DEFAULT_CACHE} = await import(pathToFileURL(path.join(HERE, 'three3d.mjs')));
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const cacheDir = path.resolve(opt('--cache', DEFAULT_CACHE));

if (argv[0] === '--worker') {   // 자식: 받은 목록을 차례로 굽는다
  const list = JSON.parse(fs.readFileSync(argv[1], 'utf8'));
  let R = await open3d({cacheDir}), n = 0;
  for (const p of list) {
    try { await R.frame(p); }
    catch (e) { console.error(`[bake3d] 다시 시도(브라우저를 새로 띄움): ${e.message.split('\n')[0]}`); await R.close().catch(() => {}); R = await open3d({cacheDir}); await R.frame(p); }   // 드물게 페이지의 fetch 가 끊긴다
    n++; if (n % 10 === 0 || n === list.length) process.stdout.write(`${n}\n`); }
  await R.close();
  process.exit(0);
}

let all;
if (argv.includes('--plan')) {   // 타임라인 → plan → at(P, i/30) — render.mjs 의 프레임 시각과 같다(start 0, fps 30)
  const {loadTimeline} = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/timeline.mjs')));
  const tl = loadTimeline(path.resolve(opt('--timeline', path.join(ROOT, 'outputs/brain-synapse/narration/timeline.json'))));
  const {plan, at} = await import(pathToFileURL(path.join(HERE, 'plan.mjs')));
  const P = plan(tl), fps = 30, a = +opt('--from', 0), b = Math.min(tl.duration, +opt('--to', tl.duration));
  all = [];
  for (let i = Math.ceil(a * fps - 1e-9), n = Math.round(tl.duration * fps); i < n && i / fps <= b; i++) { const A = at(P, i / fps); if (A) { all.push(A.p); if (A.over) all.push(A.over.p); } }
} else {
  const file = argv.find((a, i) => !a.startsWith('--') && !['--procs', '--cache', '--timeline', '--from', '--to'].includes(argv[i - 1]));
  if (!file) { console.error('사용법: node tools/bake3d.mjs <인자목록.json> | --plan [--timeline F] [--from A --to B]  [--procs N] [--cache DIR]'); process.exit(2); }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')); all = Array.isArray(raw) ? raw : raw.frames;
}
fs.mkdirSync(cacheDir, {recursive: true});
const seen = new Set(), todo = [];
for (const p0 of all) { const p = roundArgs(p0), k = cacheKey(p); if (seen.has(k)) continue; seen.add(k); if (!fs.existsSync(path.join(cacheDir, k + '.bin'))) todo.push(p); }
console.log(`[bake3d] 인자 ${all.length}개, 서로 다른 것 ${seen.size}개, 구울 것 ${todo.length}개 → ${path.relative(ROOT, cacheDir)}`);
if (!todo.length) process.exit(0);
const procs = Math.max(1, Math.min(todo.length, +opt('--procs', Math.max(1, Math.floor(os.cpus().length / 2)))));
const tmp = path.join(cacheDir, `.bake-${process.pid}`); fs.mkdirSync(tmp, {recursive: true});
const t0 = Date.now(), done = new Array(procs).fill(0);
const runs = Array.from({length: procs}, (_, w) => {
  const part = todo.filter((_, i) => i % procs === w), f = path.join(tmp, `w${w}.json`);   // 번갈아 나눈다(장면마다 무게가 달라도 고르게)
  fs.writeFileSync(f, JSON.stringify(part));
  return new Promise((resolve, reject) => {
    const ch = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', f, '--cache', cacheDir], {stdio: ['ignore', 'pipe', 'inherit']});
    ch.stdout.on('data', d => { const n = +String(d).trim().split('\n').pop(); if (n) { done[w] = n; const s = done.reduce((a, b) => a + b, 0), el = (Date.now() - t0) / 1000;
      process.stdout.write(`\r[bake3d] ${s}/${todo.length}  ${(s / el).toFixed(2)} 프레임/초  남은 시간 약 ${Math.round((todo.length - s) / Math.max(1e-6, s / el))}초   `); } });
    ch.on('close', code => (code === 0 ? resolve() : reject(new Error(`[bake3d] 작업자 ${w} 가 ${code} 로 끝났습니다`))));
  });
});
try { await Promise.all(runs); } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
const el = (Date.now() - t0) / 1000;
console.log(`\n[bake3d] ${todo.length}장 ${el.toFixed(1)}초 (${(todo.length / el).toFixed(2)} 프레임/초, 프로세스 ${procs}개)`);
