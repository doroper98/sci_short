// 88 전류 — sound.json 을 같은 시계(plan.mjs)에서 만든다(PLAN.md 6절).
//   node episodes/electric-current/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님 — 전기장과 전자의 운동에는 소리가 없다). 기본음 700 Hz 아래, 음악 없음.
//  작업자 A 의 장면(plan.sounds): 스위치 tick(닫힘 520·열림 360 Hz), 전구 켜짐 swell, 앞머리가 퍼지는 동안 chirp 200 → 520 Hz,
//    무리가 기어가는 동안 낮은 지속음 + 6시간 눈금 tick, 통념의 점이 달리는 마른 tick, 1897 tick + tone.
//  작업자 B(sea·loop)·C(ac·transformer)의 장면: scenes_b.mjs 의 soundsB(tl), scenes_c.mjs 의 soundsC(tl)(있으면) 그대로.
// 이 파일이 쓰는 sound.json 은 생성물이다 — 손으로 고치지 말 것.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/electric-current/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl)), n = {A: ev.length, B: 0, C: 0};
for (const [file, fn, who] of [['./scenes_b.mjs', 'soundsB', 'B'], ['./scenes_c.mjs', 'soundsC', 'C']]) {
  try {
    const m = await import(file);
    if (m[fn]) { const e = m[fn](tl) || []; n[who] = e.length; ev.push(...e); }
  } catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND') console.warn(`[make_sound] ${file} 가 아직 없습니다 — 작업자 ${who} 장면 소리 없이 씁니다`);
    else console.warn(`[make_sound] ${file} 를 읽지 못했습니다 — 작업자 ${who} 장면 소리 없이 씁니다:`, e.message);
  }
}
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
const tAt = e => (typeof e.at === 'number' ? e.at : tl.at(e.at));
ev.sort((a, b) => tAt(a) - tAt(b));
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 plan.mjs 의 같은 시계(hook·origin·push·race·close)와 scenes_b.mjs 의 soundsB(sea·loop), scenes_c.mjs 의 soundsC(ac·transformer)로 만든다 — 손으로 고치지 말 것. 기본음 700 Hz 아래, 음악 없음.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개(A ${n.A}, B ${n.B}, C ${n.C}) → episodes/electric-current/sound.json (타임라인 ${path.relative(root, tlFile)})`);
