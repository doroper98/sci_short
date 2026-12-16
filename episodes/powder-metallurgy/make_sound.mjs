// 60 분말야금 — sound.json 을 같은 시계(plan.mjs)에서 만든다. 손으로 고치지 말 것.
//   node episodes/powder-metallurgy/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님 — 공정의 사건을 알아듣게 만든 음이며, 실제 장치의 소리를 녹음한 것이 아니다). 기본음·잡음 대역 700 Hz 아래, 음악 없음.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/powder-metallurgy/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 plan.mjs 의 같은 시계로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 700 Hz 아래, 음악 없음.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개 → episodes/powder-metallurgy/sound.json`);
