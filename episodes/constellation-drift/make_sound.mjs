// 80 별자리는 수만 년 뒤 어떻게 변할까 — sound.json 을 같은 시계(plan.mjs)에서 만든다(PLAN.md 6절).
//   node episodes/constellation-drift/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님). 기본음 700 Hz 아래, 음악 없음.
//  작업자 A 의 장면(plan.sounds): 시간이 달릴 때 chirp(높이 = |년|: 지금 160 Hz → 10만 년 420 Hz, 크기 = 달리는 빠르기),
//    1만 년 눈금을 지날 때 낮은 tick('지금'을 지날 때는 조금 높게), 멈춤·되감기 끝 = 짧은 tone, 이름표·고리 = 작은 tick.
//    핵심 비교(5만 년 멈춤, 오리온)에서는 tick 을 비운다.
//  작업자 B 의 장면: scenes_b.mjs 의 soundsB(tl)(있으면) 그대로.
// 이 파일이 쓰는 sound.json 은 생성물이다 — 손으로 고치지 말 것.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const REAL = path.join(root, 'outputs/constellation-drift/narration/timeline.json'), FIX = path.join(root, 'outputs/constellation-drift/fixture/timeline.json');
const tlFile = path.resolve(arg('--timeline', fs.existsSync(REAL) ? REAL : FIX));
if (tlFile === FIX) console.warn('[make_sound] 실제 타임라인이 없어 가짜 타임라인(fixture)으로 만듭니다 — 타임라인이 생기면 다시 돌릴 것');
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
let nB = 0;
try {
  const m = await import('./scenes_b.mjs');
  if (m.soundsB) { const eb = m.soundsB(tl) || []; nB = eb.length; ev.push(...eb); }
} catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') console.warn('[make_sound] scenes_b.mjs 를 읽지 못했습니다 — 작업자 A 장면 소리만 씁니다:', e.message); }
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
const tAt = e => (typeof e.at === 'number' ? e.at : tl.at(e.at));
ev.sort((a, b) => tAt(a) - tAt(b));
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 plan.mjs 의 같은 시계(hook·origin·axis·future·close)와 scenes_b.mjs 의 soundsB(depth·motion)로 만든다 — 손으로 고치지 말 것. 기본음 700 Hz 아래, 음악 없음.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개(A ${ev.length - nB}, B ${nB}) → episodes/constellation-drift/sound.json (타임라인 ${path.relative(root, tlFile)})`);
