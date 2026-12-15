// 110 불멸의 해파리 — sound.json 을 같은 시계(plan.mjs)에서 만든다. 손으로 고치지 말 것.
//   node episodes/immortal-jellyfish/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님 — 물을 밀어내는 소리·오르내리는 설명용 음·작은 톡 소리). 기본음·잡음 대역 700 Hz 아래, 음악 없음.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/immortal-jellyfish/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
ev.sort((a, b) => tl.at(a.at) - tl.at(b.at));   // at 은 낱말 기준 시각(문장·낱말) — 실제 음성의 시각표로 정렬
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). at 은 대부분 낱말 기준(문장·낱말·offset)이라 실제 음성 시각에 맞춰 풀린다. make_sound.mjs 가 plan.mjs 의 같은 시계로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 700 Hz 아래, 음악 없음.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개 → episodes/immortal-jellyfish/sound.json`);
