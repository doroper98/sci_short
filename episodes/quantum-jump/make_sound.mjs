// 97 양자 도약 — sound.json 을 같은 시계(plan.mjs)에서 만든다.   node episodes/quantum-jump/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님 — 원자의 일에는 소리가 없다). 기본음 700 Hz 아래, 음악 없음(2026-12-08 사용자: "아 음악은 그럼 그냥 넣지 마."), 내레이션보다 작게.
// 에너지 값이 높을수록 높은 소리(첫째 220 Hz, 둘째 330 Hz, 셋째 440 Hz). 이 파일이 쓰는 sound.json 은 생성물이다 — 손으로 고치지 말 것.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/quantum-jump/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl));
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
for (const e of ev) if (!(e.at >= 0 && e.at < tl.duration)) throw new Error(`소리 사건 ${e.id} 의 시각 ${e.at} 가 0~${tl.duration} 밖입니다`);
ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 plan.mjs 의 같은 시계로 만든다 — 손으로 고치지 말 것. 에너지 값이 높을수록 높은 소리(첫째 220, 둘째 330, 셋째 440 Hz). 기본음 700 Hz 아래, 음악 없음.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개 → episodes/quantum-jump/sound.json (타임라인 ${path.relative(root, tlFile)})`);
