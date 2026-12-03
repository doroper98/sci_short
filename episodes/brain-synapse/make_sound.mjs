// 79 뇌의 용량과 시냅스 — sound.json 을 같은 시계(plan.mjs)에서 만든다. 실행: node episodes/brain-synapse/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님). 기본음·잡음 대역 모두 700 Hz 아래, 음악 없음(PLAN.md 12절).
//  3D 장면(plan.sounds): 전기 신호 도착 = 낮은 swell, 칼슘이 들어옴 = 낮은 tick 여섯, 융합 = 낮게 거른 noise, 수용체 열림 = tick,
//    받는 쪽 전압 = epsp 를 따라가는 chirp(180 → 300 Hz, 크기 ∝ epsp — 강화 뒤에는 같은 전달이 더 크게), 치워짐 = 내려가는 whoosh,
//    강화로 수용체가 하나 더해질 때 = 작은 tick. 비교(s16)에서는 전압 소리 하나만 둔다.
//  2D 장면: scenes2d.mjs 의 sounds2d(tl)(있으면) 그대로.
// 이 파일이 쓰는 sound.json 은 생성물이다 — 손으로 고치지 말 것.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tl = loadTimeline(path.resolve(arg('--timeline', path.join(root, 'outputs/brain-synapse/narration/timeline.json'))));
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
let n2 = 0;
try {
  const m = await import('./scenes2d.mjs');
  if (m.sounds2d) { const e2 = m.sounds2d(tl) || []; n2 = e2.length; ev.push(...e2); }
} catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') console.warn('[make_sound] scenes2d.mjs 를 읽지 못했습니다 — 3D 장면 소리만 씁니다:', e.message); }
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
const tAt = e => (typeof e.at === 'number' ? e.at : tl.at(e.at));
ev.sort((a, b) => tAt(a) - tAt(b));
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 plan.mjs 의 같은 시계(3D 장면)와 scenes2d.mjs 의 sounds2d(2D 장면)로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 모두 700 Hz 아래, 음악 없음.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개(3D ${ev.length - n2}, 2D ${n2}) → episodes/brain-synapse/sound.json`);
