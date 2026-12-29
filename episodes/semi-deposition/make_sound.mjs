// 105 반도체 공정 5 증착 — sound.json 을 같은 시계(plan.mjs)에서 만든다. 손으로 고치지 말 것.
//   node episodes/semi-deposition/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님 — 공정의 사건을 알아듣게 만든 음이며, 실제 장치의 소리를 녹음한 것이 아니다). 기본음·잡음 대역 700 Hz 아래.
// 배경음악은 sound.json 에 적지 않는다 — 2026-12-29 결정으로 새 편은 config/music.json 의 기본곡을 run.sh mix 가 깐다.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/semi-deposition/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 plan.mjs 의 같은 시계로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 700 Hz 아래. 배경음악은 config/music.json 기본곡(run.sh mix).',
  ambient: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개 → episodes/semi-deposition/sound.json`);
