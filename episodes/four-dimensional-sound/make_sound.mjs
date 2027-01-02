// 131 4차원의 소리 — sound.json 을 같은 시계(plan.mjs)에서 만든다. 손으로 고치지 말 것.
//   node episodes/four-dimensional-sound/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님 — 짧은 소리 하나와, 계산한 꼬리 세기를 그대로 따라 줄어드는 잡음). 기본음·잡음 대역 700 Hz 아래. 배경음악은 여기 적지 않는다: 기본곡과 크기는 config/music.json 에서 온다.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/four-dimensional-sound/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
ev.sort((a, b) => tl.at(a.at) - tl.at(b.at));   // at 은 낱말 기준 시각(문장·낱말) — 실제 음성의 시각표로 정렬
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). at 은 대부분 낱말 기준(문장·낱말·offset)이라 실제 음성 시각에 맞춰 풀린다. make_sound.mjs 가 plan.mjs 의 같은 시계로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 700 Hz 아래. 음악은 config/music.json 의 기본곡.',
  ambient: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개 → episodes/four-dimensional-sound/sound.json`);
