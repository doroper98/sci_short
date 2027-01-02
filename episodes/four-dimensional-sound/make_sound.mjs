// 131 4차원의 소리 — sound.json 을 같은 시계(plan.mjs)에서 만든다. 손으로 고치지 말 것.
//   node episodes/four-dimensional-sound/make_sound.mjs [--timeline F]
// sound.json 은 화면 안내음, real_sound.json 은 천둥·풍선·꼬리(tools/real_sound.py). 모두 만든 소리(녹음 아님). 배경음악은 여기 적지 않는다: 기본곡과 크기는 config/music.json 에서 온다.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/four-dimensional-sound/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const all = sounds(plan(tl)), ev = all.filter(e => !e.kind.startsWith('real-')), real = all.filter(e => e.kind.startsWith('real-'));
const ids = new Set(); for (const e of all) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
ev.sort((a, b) => tl.at(a.at) - tl.at(b.at));   // at 은 낱말 기준 시각(문장·낱말) — 실제 음성의 시각표로 정렬
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). at 은 대부분 낱말 기준(문장·낱말·offset)이라 실제 음성 시각에 맞춰 풀린다. make_sound.mjs 가 plan.mjs 의 같은 시계로 만든다 — 손으로 고치지 말 것. 천둥·풍선·꼬리는 real_sound.json. 음악은 config/music.json 의 기본곡.',
  ambient: {enabled: false}, events: ev}, null, 1) + '\n');
// 천둥·풍선·꼬리는 tools/real_sound.py 가 만든다. dist = 번개 줄의 점마다 마이크까지의 거리(들판 좌표, world3d 의 BOLT·MIC)
// 거리표는 모델을 불러와야 해서 느리다: 이미 있으면 그대로 쓰고, 번개 줄이나 마이크를 바꿨으면 --dist 로 다시 잰다
const RS = path.join(here, 'real_sound.json'), old = fs.existsSync(RS) && !argv.includes('--dist') ? JSON.parse(fs.readFileSync(RS, 'utf8')).dist : null;
const dist = old ?? await import('./world3d.mjs').then(W => W.along(W.BOLT, 240).map(v => +v.distanceTo(W.MIC).toFixed(4)));
fs.writeFileSync(RS, JSON.stringify({version: 1, notes: 'make_sound.mjs 가 plan.mjs 의 시계와 world3d.mjs 의 번개 줄에서 만든다 — 손으로 고치지 말 것. 모두 계산해 만든 소리(녹음 아님).', dist, events: real.map(({id, at, kind, params, means}) => ({id, at, kind: kind.slice(5), ...params, means}))}, null, 1) + '\n');
console.log(`[make_sound] 실제처럼 만든 소리 ${real.length}개 → real_sound.json`);
console.log(`[make_sound] ${ev.length}개 → episodes/four-dimensional-sound/sound.json`);
process.exit(0);
