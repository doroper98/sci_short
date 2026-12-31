// 불멍 — sound.json 을 같은 시계(plan.mjs)에서 만든다. 손으로 고치지 말 것.
//   node episodes/fire-gazing/make_sound.mjs [--timeline F]
// 여기에는 뇌파 실험의 '삐' 소리(합성음)만 있다. 불 소리는 실제 모닥불 녹음(ESC-50)의 알갱이로 만들고, run.sh sfx 가 tools/fire_sound.py 로 더한다.
// 배경음악은 sound.json 에 적지 않는다 — 2026-12-29 결정으로 새 편은 config/music.json 의 기본곡을 run.sh mix 가 깐다.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/fire-gazing/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '뇌파 실험의 삐 소리만 합성음. make_sound.mjs 가 plan.mjs 의 같은 시계로 만든다 — 손으로 고치지 말 것. 불 소리는 실제 모닥불 녹음에서 뗀 알갱이를 화면의 튐과 같은 시각에 놓은 것(tools/fire_sound.py, 출처는 brief.md). 배경음악은 config/music.json 기본곡(run.sh mix).',
  ambient: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개 → episodes/fire-gazing/sound.json`);
const pl = plan(tl); fs.writeFileSync(path.join(path.dirname(tlFile), '..', 'fire-plan.json'), JSON.stringify({win: pl.win, beds: pl.beds, extra: pl.extra}));
